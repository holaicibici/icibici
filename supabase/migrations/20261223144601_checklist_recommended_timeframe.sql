-- Add optional recommended_timeframe for workshop 'revisar_pronto' items
-- so both mechanics and cyclists share an explicit timeframe promise.

alter table public.booking_component_reports
  add column if not exists recommended_timeframe text
    check (
      recommended_timeframe is null
      or recommended_timeframe in ('proxima_mantencion', '500_km', '1000_km', '1_3_meses')
    );

alter table public.bike_component_statuses
  add column if not exists recommended_timeframe text
    check (
      recommended_timeframe is null
      or recommended_timeframe in ('proxima_mantencion', '500_km', '1000_km', '1_3_meses')
    );

-- Update save_booking_checklist_draft to persist recommended_timeframe
create or replace function public.save_booking_checklist_draft(
  p_booking_id bigint,
  p_items jsonb,
  p_mechanic_notes text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_item jsonb;
  v_key text;
  v_label text;
  v_status text;
  v_action text;
  v_timeframe text;
  v_note text;
  v_keys text[] := '{}'::text[];
  v_saved_count integer := 0;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  select b.* into v_booking
  from public.bookings b
  join public.workshops w on w.id = b.workshop_id
  where b.id = p_booking_id
    and w.owner_id = v_uid
  for update of b;

  if not found then
    raise exception 'No tienes permisos sobre esta reserva.';
  end if;

  if v_booking.status not in ('confirmed', 'received') then
    raise exception 'Solo puedes editar el checklist de reservas confirmadas o recibidas en taller.';
  end if;

  if jsonb_typeof(p_items) <> 'array' then
    raise exception 'El formato del checklist no es válido.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_key := trim(coalesce(v_item->>'component_key', ''));
    v_label := trim(coalesce(v_item->>'component_label', ''));
    v_status := trim(coalesce(v_item->>'status', 'bien'));
    v_action := nullif(trim(coalesce(v_item->>'action_performed', '')), '');
    v_timeframe := nullif(trim(coalesce(v_item->>'recommended_timeframe', '')), '');
    v_note := nullif(trim(coalesce(v_item->>'note', '')), '');

    if v_action is not null and v_action not in ('inspeccion', 'servicio', 'cambio') then
      v_action := null;
    end if;

    if v_status <> 'revisar_pronto' or v_timeframe not in ('proxima_mantencion', '500_km', '1000_km', '1_3_meses') then
      v_timeframe := null;
    end if;

    if v_key <> '' and v_label <> '' and v_status in ('bien', 'revisar_pronto', 'cambiar_ahora') then
      v_keys := array_append(v_keys, v_key);

      insert into public.booking_component_reports (
        booking_id,
        component_key,
        component_label,
        status,
        note,
        action_performed,
        recommended_timeframe
      ) values (
        v_booking.id,
        v_key,
        v_label,
        v_status,
        v_note,
        coalesce(
          v_action,
          case when v_status = 'bien' then 'servicio' else 'inspeccion' end
        ),
        v_timeframe
      )
      on conflict (booking_id, component_key) do update set
        component_label = excluded.component_label,
        status = excluded.status,
        note = excluded.note,
        action_performed = excluded.action_performed,
        recommended_timeframe = excluded.recommended_timeframe;

      v_saved_count := v_saved_count + 1;
    end if;
  end loop;

  if array_length(v_keys, 1) is null then
    delete from public.booking_component_reports r
    where r.booking_id = v_booking.id;
  else
    delete from public.booking_component_reports r
    where r.booking_id = v_booking.id
      and not (r.component_key = any(v_keys));
  end if;

  update public.bookings b
  set mechanic_notes = nullif(trim(coalesce(p_mechanic_notes, '')), '')
  where b.id = v_booking.id;

  return v_saved_count;
end;
$$;

revoke all on function public.save_booking_checklist_draft(bigint, jsonb, text) from public;
grant execute on function public.save_booking_checklist_draft(bigint, jsonb, text) to authenticated;

-- Update close_booking_with_checklist to persist recommended_timeframe
create or replace function public.close_booking_with_checklist(
  p_booking_id bigint,
  p_items jsonb,
  p_mechanic_notes text default null
)
returns table (
  booking_id bigint,
  pickup_qr_code text,
  status text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_item jsonb;
  v_key text;
  v_label text;
  v_status text;
  v_action text;
  v_timeframe text;
  v_note text;
  v_keys text[] := '{}'::text[];
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  select b.* into v_booking
  from public.bookings b
  join public.workshops w on w.id = b.workshop_id
  where b.id = p_booking_id
    and w.owner_id = v_uid
  for update of b;

  if not found then
    raise exception 'No tienes permisos sobre esta reserva.';
  end if;

  if v_booking.status not in ('confirmed', 'received') then
    raise exception 'Solo puedes cerrar reservas confirmadas o recibidas en taller.';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Completa el estado de al menos un componente antes de cerrar.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_key := trim(coalesce(v_item->>'component_key', ''));
    v_label := trim(coalesce(v_item->>'component_label', ''));
    v_status := trim(coalesce(v_item->>'status', 'bien'));
    v_action := nullif(trim(coalesce(v_item->>'action_performed', '')), '');
    v_timeframe := nullif(trim(coalesce(v_item->>'recommended_timeframe', '')), '');
    v_note := nullif(trim(coalesce(v_item->>'note', '')), '');

    if v_action is not null and v_action not in ('inspeccion', 'servicio', 'cambio') then
      v_action := null;
    end if;

    if v_status <> 'revisar_pronto' or v_timeframe not in ('proxima_mantencion', '500_km', '1000_km', '1_3_meses') then
      v_timeframe := null;
    end if;

    if v_key <> '' and v_label <> '' and v_status in ('bien', 'revisar_pronto', 'cambiar_ahora') then
      v_keys := array_append(v_keys, v_key);

      insert into public.booking_component_reports (
        booking_id,
        component_key,
        component_label,
        status,
        note,
        action_performed,
        recommended_timeframe
      ) values (
        v_booking.id,
        v_key,
        v_label,
        v_status,
        v_note,
        coalesce(
          v_action,
          case when v_status = 'bien' then 'servicio' else 'inspeccion' end
        ),
        v_timeframe
      )
      on conflict (booking_id, component_key) do update set
        component_label = excluded.component_label,
        status = excluded.status,
        note = excluded.note,
        action_performed = excluded.action_performed,
        recommended_timeframe = excluded.recommended_timeframe;
    end if;
  end loop;

  if array_length(v_keys, 1) is null then
    raise exception 'Completa el estado de al menos un componente válido antes de cerrar.';
  end if;

  delete from public.booking_component_reports r
  where r.booking_id = v_booking.id
    and not (r.component_key = any(v_keys));

  update public.bookings b
  set status = 'ready_for_pickup',
      received_at = coalesce(b.received_at, now()),
      ready_at = now(),
      mechanic_notes = nullif(trim(coalesce(p_mechanic_notes, '')), '')
  where b.id = v_booking.id;

  return query select v_booking.id, v_booking.pickup_qr_code, 'ready_for_pickup'::text;
end;
$$;

revoke all on function public.close_booking_with_checklist(bigint, jsonb, text) from public;
grant execute on function public.close_booking_with_checklist(bigint, jsonb, text) to authenticated;

-- Update confirm_pickup_qr to copy recommended_timeframe into bike_component_statuses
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
      action_performed,
      recommended_timeframe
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
      coalesce(
        r.action_performed,
        case when r.status = 'bien' then 'servicio' else 'inspeccion' end
      ),
      case when r.status = 'revisar_pronto' then r.recommended_timeframe else null end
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
      recommended_timeframe = excluded.recommended_timeframe,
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

-- Update get_workshop_bookings_bike_context to include recommended_timeframe
create or replace function public.get_workshop_bookings_bike_context(
  p_workshop_id bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_bikes jsonb := '[]'::jsonb;
  v_statuses jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  if not exists (
    select 1
    from public.workshops w
    where w.id = p_workshop_id
      and w.owner_id = v_uid
  ) then
    raise exception 'No tienes permisos sobre este taller.';
  end if;

  with workshop_bike_ids as (
    select distinct b.bike_id
    from public.bookings b
    where b.workshop_id = p_workshop_id
      and b.bike_id is not null
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', bk.id,
        'nickname', bk.nickname,
        'brand', bk.brand,
        'model', bk.model,
        'bike_type_slug', bk.bike_type_slug,
        'brake_type', bk.brake_type,
        'drivetrain_type', bk.drivetrain_type,
        'photo_path', bk.photo_path,
        'odometer_km', bk.odometer_km,
        'odometer_source', bk.odometer_source,
        'odometer_updated_at', bk.odometer_updated_at,
        'usage_condition', bk.usage_condition,
        'maintenance_started_at', bk.maintenance_started_at,
        'maintenance_baseline_km', bk.maintenance_baseline_km,
        'equipment_flags', coalesce(bk.equipment_flags, '{}'::jsonb),
        'created_at', bk.created_at
      )
    ),
    '[]'::jsonb
  )
  into v_bikes
  from public.bikes bk
  join workshop_bike_ids wbi on wbi.bike_id = bk.id;

  with workshop_bike_ids as (
    select distinct b.bike_id
    from public.bookings b
    where b.workshop_id = p_workshop_id
      and b.bike_id is not null
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'bike_id', s.bike_id,
        'component_key', s.component_key,
        'component_label', s.component_label,
        'status', s.status,
        'note', s.note,
        'workshop_name', s.workshop_name,
        'checked_at', s.checked_at,
        'source', s.source,
        'last_serviced_km', s.last_serviced_km,
        'last_serviced_at', s.last_serviced_at,
        'action_performed', s.action_performed,
        'recommended_timeframe', s.recommended_timeframe
      )
    ),
    '[]'::jsonb
  )
  into v_statuses
  from public.bike_component_statuses s
  join workshop_bike_ids wbi on wbi.bike_id = s.bike_id;

  return jsonb_build_object(
    'bikes', v_bikes,
    'component_statuses', v_statuses
  );
end;
$$;

revoke all on function public.get_workshop_bookings_bike_context(bigint) from public;
grant execute on function public.get_workshop_bookings_bike_context(bigint) to authenticated;
