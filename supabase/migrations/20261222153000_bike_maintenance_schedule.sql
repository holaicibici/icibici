-- Bike maintenance schedule & Strava-ready component wear tracking:
-- 1. Extend public.bikes with usage condition, odometer provenance, baseline moment zero, and optional equipment flags.
-- 2. Extend public.bike_component_statuses with source ('workshop' | 'cyclist'), last_serviced_km/at, and action_performed.
-- 3. Allow cyclists to insert/update/delete their own 'cyclist'-sourced component logs via RLS.
-- 4. Update public.confirm_pickup_qr to record workshop maintenance baselines on completed visits.

-- 1. Extend public.bikes
alter table public.bikes
  add column if not exists usage_condition text not null default 'normal'
    check (usage_condition in ('normal', 'severo')),
  add column if not exists odometer_source text not null default 'manual'
    check (odometer_source in ('manual', 'strava')),
  add column if not exists odometer_updated_at timestamptz,
  add column if not exists maintenance_started_at timestamptz,
  add column if not exists maintenance_baseline_km integer not null default 0
    check (maintenance_baseline_km >= 0),
  add column if not exists equipment_flags jsonb not null default '{}'::jsonb;

update public.bikes
set maintenance_started_at = coalesce(created_at, now())
where maintenance_started_at is null;

alter table public.bikes
  alter column maintenance_started_at set not null,
  alter column maintenance_started_at set default now();

-- 2. Extend public.bike_component_statuses
alter table public.bike_component_statuses
  add column if not exists source text not null default 'workshop'
    check (source in ('workshop', 'cyclist')),
  add column if not exists last_serviced_km integer
    check (last_serviced_km is null or last_serviced_km >= 0),
  add column if not exists last_serviced_at timestamptz,
  add column if not exists action_performed text
    check (action_performed is null or action_performed in ('inspeccion', 'servicio', 'cambio'));

update public.bike_component_statuses
set last_serviced_at = checked_at
where status = 'bien'
  and last_serviced_at is null;

-- 3. Grants and owner RLS policies for cyclist self-logged component maintenance
grant insert, update, delete on public.bike_component_statuses to authenticated;

drop policy if exists "bike_component_statuses_owner_insert" on public.bike_component_statuses;
create policy "bike_component_statuses_owner_insert"
  on public.bike_component_statuses
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and source = 'cyclist'
    and exists (
      select 1
      from public.bikes b
      where b.id = bike_id
        and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "bike_component_statuses_owner_update" on public.bike_component_statuses;
create policy "bike_component_statuses_owner_update"
  on public.bike_component_statuses
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and source = 'cyclist'
    and exists (
      select 1
      from public.bikes b
      where b.id = bike_id
        and b.user_id = (select auth.uid())
    )
  );

drop policy if exists "bike_component_statuses_owner_delete" on public.bike_component_statuses;
create policy "bike_component_statuses_owner_delete"
  on public.bike_component_statuses
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and source = 'cyclist'
  );

-- 4. Update confirm_pickup_qr so completed workshop visits record source/baseline cleanly
create or replace function public.confirm_pickup_qr(
  p_workshop_id bigint,
  p_qr_code text
)
returns table (
  booking_id bigint,
  booking_code text,
  customer_name text,
  service_label text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_workshop_name text;
  v_booking public.bookings%rowtype;
  v_bike_odometer_km integer;
  v_clean_qr text := upper(trim(coalesce(p_qr_code, '')));
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  select w.name into v_workshop_name
  from public.workshops w
  where w.id = p_workshop_id
    and w.owner_id = v_uid;

  if not found then
    raise exception 'No tienes permisos sobre este taller.';
  end if;

  if v_clean_qr = '' then
    raise exception 'Ingresa el código QR de retiro.';
  end if;

  select b.* into v_booking
  from public.bookings b
  where b.workshop_id = p_workshop_id
    and upper(b.pickup_qr_code) = v_clean_qr
  for update of b;

  if not found then
    raise exception 'No encontramos ninguna reserva con ese código QR en tu taller.';
  end if;

  if v_booking.status = 'completed' then
    raise exception 'Este código QR ya fue validado anteriormente.';
  end if;

  if v_booking.status <> 'ready_for_pickup' then
    raise exception 'Primero debes cerrar el servicio con la pauta de componentes antes de validar el retiro.';
  end if;

  update public.bookings b
  set status = 'completed',
      completed_at = now()
  where b.id = v_booking.id;

  if v_booking.bike_id is not null and v_booking.user_id is not null then
    select bk.odometer_km into v_bike_odometer_km
    from public.bikes bk
    where bk.id = v_booking.bike_id;

    insert into public.bike_component_statuses (
      bike_id,
      user_id,
      component_key,
      component_label,
      status,
      note,
      workshop_name,
      checked_at,
      source,
      last_serviced_km,
      last_serviced_at,
      action_performed
    )
    select
      v_booking.bike_id,
      v_booking.user_id,
      r.component_key,
      r.component_label,
      r.status,
      r.note,
      v_workshop_name,
      now(),
      'workshop',
      case when r.status = 'bien' then coalesce(v_bike_odometer_km, 0) else null end,
      case when r.status = 'bien' then now() else null end,
      case when r.status = 'bien' then 'servicio' else 'inspeccion' end
    from public.booking_component_reports r
    where r.booking_id = v_booking.id
    on conflict (bike_id, component_key) do update set
      component_label = excluded.component_label,
      status = excluded.status,
      note = excluded.note,
      workshop_name = excluded.workshop_name,
      checked_at = excluded.checked_at,
      source = 'workshop',
      action_performed = excluded.action_performed,
      last_serviced_km = case
        when excluded.status = 'bien' then excluded.last_serviced_km
        else public.bike_component_statuses.last_serviced_km
      end,
      last_serviced_at = case
        when excluded.status = 'bien' then excluded.last_serviced_at
        else public.bike_component_statuses.last_serviced_at
      end;
  end if;

  return query select v_booking.id, v_booking.booking_code, v_booking.customer_name, v_booking.service_label;
end;
$$;
