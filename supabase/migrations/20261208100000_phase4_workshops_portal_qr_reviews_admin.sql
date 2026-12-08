-- Phase 4: Workshop Onboarding (T1-T5), Operational Panel (T6-T9),
-- Component Reports (A1), Verified 5-Dimension Reviews (B4), and Admin Review.
-- Local-first migration (apply to Cloud only upon explicit user approval).

-- ---------------------------------------------------------------------------
-- 1. Schema additions & new tables
-- ---------------------------------------------------------------------------

alter table public.workshops
  add column if not exists rejection_reason text;

alter table public.bookings
  add column if not exists mechanic_notes text,
  add column if not exists received_at timestamptz,
  add column if not exists ready_at timestamptz,
  add column if not exists completed_at timestamptz;

create table if not exists public.booking_component_reports (
  id bigint generated always as identity primary key,
  booking_id bigint not null references public.bookings(id) on delete cascade,
  component_key text not null,
  component_label text not null,
  status text not null check (status in ('bien', 'revisar_pronto', 'cambiar_ahora')),
  note text,
  created_at timestamptz not null default now(),
  unique (booking_id, component_key)
);

create index if not exists booking_component_reports_booking_id_idx
  on public.booking_component_reports (booking_id);

create table if not exists public.workshop_reviews (
  id bigint generated always as identity primary key,
  booking_id bigint not null unique references public.bookings(id) on delete cascade,
  workshop_id bigint not null references public.workshops(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  reviewer_name text not null,
  punctuality smallint not null check (punctuality between 1 and 5),
  response_time smallint not null check (response_time between 1 and 5),
  work_quality smallint not null check (work_quality between 1 and 5),
  kindness smallint not null check (kindness between 1 and 5),
  trust smallint not null check (trust between 1 and 5),
  overall_rating numeric(3,2) not null check (overall_rating >= 1 and overall_rating <= 5),
  comment text check (comment is null or char_length(comment) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists workshop_reviews_workshop_id_idx
  on public.workshop_reviews (workshop_id);

create index if not exists workshop_reviews_user_id_idx
  on public.workshop_reviews (user_id);

-- ---------------------------------------------------------------------------
-- 2. Trigger hardening (allow trusted SECURITY DEFINER RPCs owned by postgres)
-- ---------------------------------------------------------------------------

create or replace function private.prevent_role_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
     and new.role is distinct from old.role then
    raise exception 'No tienes permisos para modificar el rol de tu cuenta.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.protect_workshop_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if not exists (
      select 1
      from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'admin'
    ) then
      if new.status is distinct from old.status
         or new.rating_avg is distinct from old.rating_avg
         or new.review_count is distinct from old.review_count
         or new.rejection_reason is distinct from old.rejection_reason then
        raise exception 'No tienes permisos para modificar el estado o reputación del taller.' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function private.protect_workshop_status() from public, anon, authenticated;

drop trigger if exists workshops_protect_status on public.workshops;
create trigger workshops_protect_status
  before update on public.workshops
  for each row execute function private.protect_workshop_status();

-- ---------------------------------------------------------------------------
-- 3. Grants & RLS policies for workshops, services, schedules, bookings, reports, reviews
-- ---------------------------------------------------------------------------

grant update on public.workshops to authenticated;
grant insert, update, delete on public.workshop_services to authenticated;
grant insert, update, delete on public.workshop_schedules to authenticated;
grant insert, update, delete on public.workshop_blocked_dates to authenticated;
grant select on public.booking_component_reports to authenticated;
grant select on public.workshop_reviews to anon, authenticated;

alter table public.booking_component_reports enable row level security;
alter table public.workshop_reviews enable row level security;

-- Workshops: owners can update their own safe fields; admins can select and update all
create policy "Owners can update their own workshops"
  on public.workshops
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Admins can view all workshops"
  on public.workshops
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

create policy "Admins can update all workshops"
  on public.workshops
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

-- Workshop services: owners manage their own, admins read all
create policy "Owners can view their own workshop services"
  on public.workshop_services
  for select
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can insert their own workshop services"
  on public.workshop_services
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can update their own workshop services"
  on public.workshop_services
  for update
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can delete their own workshop services"
  on public.workshop_services
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Admins can view all workshop services"
  on public.workshop_services
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

-- Workshop schedules: owners manage their own
create policy "Owners can view their own workshop schedules"
  on public.workshop_schedules
  for select
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can insert their own workshop schedules"
  on public.workshop_schedules
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can update their own workshop schedules"
  on public.workshop_schedules
  for update
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can delete their own workshop schedules"
  on public.workshop_schedules
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

-- Blocked dates: owners manage their own
create policy "Owners can view their own blocked dates"
  on public.workshop_blocked_dates
  for select
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can insert their own blocked dates"
  on public.workshop_blocked_dates
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Owners can delete their own blocked dates"
  on public.workshop_blocked_dates
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

-- Bookings: workshop owners and admins can view
create policy "Workshop owners can view bookings for their workshop"
  on public.bookings
  for select
  to authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id and w.owner_id = (select auth.uid())
    )
  );

create policy "Admins can view all bookings"
  on public.bookings
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

-- Component reports: cyclists, workshop owners, and admins can select
create policy "Cyclists and workshop owners can view booking reports"
  on public.booking_component_reports
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.bookings b
      join public.workshops w on w.id = b.workshop_id
      where b.id = booking_id
        and (
          b.user_id = (select auth.uid())
          or w.owner_id = (select auth.uid())
          or exists (
            select 1 from public.profiles p
            where p.id = (select auth.uid()) and p.role = 'admin'
          )
        )
    )
  );

-- Workshop reviews: public select for approved workshops, plus owners & admins
create policy "Reviews of approved workshops are publicly viewable"
  on public.workshop_reviews
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.workshops w
      where w.id = workshop_id
        and (
          w.status = 'approved'
          or w.owner_id = (select auth.uid())
        )
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Atomic Phase 4 RPC Functions (SECURITY DEFINER, set search_path = '')
-- ---------------------------------------------------------------------------

-- T1-T5: Register workshop & promote profile role
create or replace function public.register_workshop(
  p_name text,
  p_commune_slug text,
  p_address text,
  p_phone text,
  p_description text,
  p_photo_path text,
  p_supported_bike_types text[],
  p_supported_brakes text[],
  p_supported_drivetrains text[],
  p_all_brands boolean,
  p_supported_brands text[],
  p_authorized_brands text[],
  p_services jsonb
)
returns table (
  workshop_id bigint,
  workshop_slug text,
  status text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_base_slug text;
  v_slug text;
  v_workshop_id bigint;
  v_item jsonb;
  v_service_slug text;
  v_price integer;
  v_delivery text;
  v_includes text;
  v_dow smallint;
  v_slot time;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para inscribir tu taller.';
  end if;

  if exists (select 1 from public.workshops w where w.owner_id = v_uid) then
    raise exception 'Tu cuenta ya tiene un taller inscrito.';
  end if;

  if coalesce(array_length(p_supported_bike_types, 1), 0) = 0 then
    raise exception 'Selecciona al menos un tipo de bicicleta que atiende tu taller.';
  end if;

  if coalesce(array_length(p_supported_brakes, 1), 0) = 0 then
    raise exception 'Selecciona al menos un sistema de frenos.';
  end if;

  if coalesce(array_length(p_supported_drivetrains, 1), 0) = 0 then
    raise exception 'Selecciona al menos un tipo de transmisión.';
  end if;

  if jsonb_typeof(p_services) <> 'array' or jsonb_array_length(p_services) = 0 then
    raise exception 'Debes configurar al menos un servicio con precio fijo.';
  end if;

  v_base_slug := regexp_replace(
    lower(
      translate(
        trim(p_name),
        'áéíóúüñÁÉÍÓÚÜÑ',
        'aeiouunAEIOUUN'
      )
    ),
    '[^a-z0-9]+',
    '-',
    'g'
  );
  v_base_slug := trim(both '-' from v_base_slug);
  if v_base_slug = '' then
    v_base_slug := 'taller';
  end if;

  v_slug := v_base_slug;
  if exists (select 1 from public.workshops w where w.slug = v_slug) then
    v_slug := v_base_slug || '-' || substr(encode(extensions.gen_random_bytes(2), 'hex'), 1, 4);
  end if;

  insert into public.workshops (
    owner_id,
    slug,
    name,
    commune_slug,
    address,
    phone,
    description,
    photo_path,
    status,
    supported_bike_types,
    supported_brakes,
    supported_drivetrains,
    all_brands,
    supported_brands,
    authorized_brands,
    min_advance_hours,
    max_daily_bikes
  ) values (
    v_uid,
    v_slug,
    trim(p_name),
    p_commune_slug,
    trim(p_address),
    nullif(trim(coalesce(p_phone, '')), ''),
    nullif(trim(coalesce(p_description, '')), ''),
    coalesce(nullif(trim(coalesce(p_photo_path, '')), ''), '/images/eval-puntualidad.jpg'),
    'pending',
    p_supported_bike_types,
    p_supported_brakes,
    p_supported_drivetrains,
    coalesce(p_all_brands, true),
    coalesce(p_supported_brands, '{}'),
    coalesce(p_authorized_brands, '{}'),
    12,
    8
  )
  returning id into v_workshop_id;

  for v_item in select * from jsonb_array_elements(p_services)
  loop
    v_service_slug := trim(coalesce(v_item->>'service_slug', ''));
    v_price := coalesce((v_item->>'price_clp')::integer, 0);
    v_delivery := coalesce(nullif(trim(v_item->>'estimated_delivery'), ''), '24 horas');
    v_includes := trim(coalesce(v_item->>'includes_description', ''));

    if v_service_slug <> '' and v_price > 0 then
      insert into public.workshop_services (
        workshop_id,
        service_slug,
        price_clp,
        estimated_delivery,
        includes_description,
        active
      ) values (
        v_workshop_id,
        v_service_slug,
        v_price,
        v_delivery,
        v_includes,
        true
      )
      on conflict (workshop_id, service_slug) do update set
        price_clp = excluded.price_clp,
        estimated_delivery = excluded.estimated_delivery,
        includes_description = excluded.includes_description,
        active = true;
    end if;
  end loop;

  -- Default reception schedules Mon(1)-Sat(6)
  foreach v_dow in array array[1,2,3,4,5,6]::smallint[]
  loop
    foreach v_slot in array array['09:30','11:30','15:00','17:00']::time[]
    loop
      if not (v_dow = 6 and v_slot >= '15:00'::time) then
        insert into public.workshop_schedules (workshop_id, day_of_week, slot_time, capacity, active)
        values (v_workshop_id, v_dow, v_slot, 2, true)
        on conflict (workshop_id, day_of_week, slot_time) do nothing;
      end if;
    end loop;
  end loop;

  update public.profiles
  set role = 'workshop'
  where id = v_uid
    and role = 'cyclist';

  return query select v_workshop_id, v_slug, 'pending'::text;
end;
$$;

revoke all on function public.register_workshop(text, text, text, text, text, text, text[], text[], text[], boolean, text[], text[], jsonb) from public, anon;
grant execute on function public.register_workshop(text, text, text, text, text, text, text[], text[], text[], boolean, text[], text[], jsonb) to authenticated;

-- T7: Update booking status by workshop owner
create or replace function public.update_workshop_booking_status(
  p_booking_id bigint,
  p_action text
)
returns table (
  booking_id bigint,
  status text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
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

  if p_action = 'mark_received' then
    if v_booking.status <> 'confirmed' then
      raise exception 'Solo se puede marcar como recibida una reserva confirmada.';
    end if;
    update public.bookings b
    set status = 'received',
        received_at = now()
    where b.id = v_booking.id;
    return query select v_booking.id, 'received'::text;

  elsif p_action = 'mark_no_show' then
    if v_booking.status <> 'confirmed' then
      raise exception 'Solo puedes marcar no-show en reservas confirmadas.';
    end if;
    update public.bookings b
    set status = 'no_show'
    where b.id = v_booking.id;
    return query select v_booking.id, 'no_show'::text;

  elsif p_action = 'cancel_by_workshop' then
    if v_booking.status not in ('confirmed', 'received') then
      raise exception 'Esta reserva ya no puede cancelarse.';
    end if;
    update public.bookings b
    set status = 'cancelled_by_workshop',
        cancelled_at = now(),
        cancellation_refund_pct = 100,
        payment_status = 'refunded'
    where b.id = v_booking.id;
    return query select v_booking.id, 'cancelled_by_workshop'::text;

  else
    raise exception 'Acción no reconocida.';
  end if;
end;
$$;

revoke all on function public.update_workshop_booking_status(bigint, text) from public, anon;
grant execute on function public.update_workshop_booking_status(bigint, text) to authenticated;

-- T8: Close booking with 3-state component checklist and make ready for QR pickup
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
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_item jsonb;
  v_key text;
  v_label text;
  v_status text;
  v_note text;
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
    v_note := nullif(trim(coalesce(v_item->>'note', '')), '');

    if v_key <> '' and v_label <> '' and v_status in ('bien', 'revisar_pronto', 'cambiar_ahora') then
      insert into public.booking_component_reports (
        booking_id,
        component_key,
        component_label,
        status,
        note
      ) values (
        v_booking.id,
        v_key,
        v_label,
        v_status,
        v_note
      )
      on conflict (booking_id, component_key) do update set
        component_label = excluded.component_label,
        status = excluded.status,
        note = excluded.note;
    end if;
  end loop;

  update public.bookings b
  set status = 'ready_for_pickup',
      received_at = coalesce(b.received_at, now()),
      ready_at = now(),
      mechanic_notes = nullif(trim(coalesce(p_mechanic_notes, '')), '')
  where b.id = v_booking.id;

  return query select v_booking.id, v_booking.pickup_qr_code, 'ready_for_pickup'::text;
end;
$$;

revoke all on function public.close_booking_with_checklist(bigint, jsonb, text) from public, anon;
grant execute on function public.close_booking_with_checklist(bigint, jsonb, text) to authenticated;

-- T9 + A1: Confirm pickup with QR code and sync bike_component_statuses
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
declare
  v_uid uuid := auth.uid();
  v_workshop_name text;
  v_booking public.bookings%rowtype;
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

  -- A1: Sync component wear statuses to cyclist's saved bike
  if v_booking.bike_id is not null and v_booking.user_id is not null then
    insert into public.bike_component_statuses (
      bike_id,
      user_id,
      component_key,
      component_label,
      status,
      note,
      workshop_name,
      checked_at
    )
    select
      v_booking.bike_id,
      v_booking.user_id,
      r.component_key,
      r.component_label,
      r.status,
      r.note,
      v_workshop_name,
      now()
    from public.booking_component_reports r
    where r.booking_id = v_booking.id
    on conflict (bike_id, component_key) do update set
      component_label = excluded.component_label,
      status = excluded.status,
      note = excluded.note,
      workshop_name = excluded.workshop_name,
      checked_at = excluded.checked_at;
  end if;

  return query select v_booking.id, v_booking.booking_code, v_booking.customer_name, v_booking.service_label;
end;
$$;

revoke all on function public.confirm_pickup_qr(bigint, text) from public, anon;
grant execute on function public.confirm_pickup_qr(bigint, text) to authenticated;

-- B4: Submit 5-dimension verified review after QR pickup completion
create or replace function public.submit_workshop_review(
  p_booking_id bigint,
  p_punctuality smallint,
  p_response_time smallint,
  p_work_quality smallint,
  p_kindness smallint,
  p_trust smallint,
  p_comment text default null,
  p_guest_token text default null
)
returns table (
  review_id bigint,
  overall_rating numeric(3,2)
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_overall numeric(3,2);
  v_review_id bigint;
  v_avg numeric(3,2);
  v_count integer;
begin
  select * into v_booking
  from public.bookings b
  where b.id = p_booking_id
    and (
      (auth.uid() is not null and b.user_id = auth.uid())
      or (p_guest_token is not null and b.guest_token = p_guest_token)
    )
  for update;

  if not found then
    raise exception 'No encontramos la reserva o no tienes permisos para evaluarla.';
  end if;

  if v_booking.status <> 'completed' then
    raise exception 'Solo puedes evaluar el taller una vez validado el retiro con código QR.';
  end if;

  if exists (select 1 from public.workshop_reviews r where r.booking_id = v_booking.id) then
    raise exception 'Esta atención ya fue evaluada.';
  end if;

  v_overall := round(
    ((p_punctuality + p_response_time + p_work_quality + p_kindness + p_trust)::numeric / 5.0),
    2
  );

  insert into public.workshop_reviews (
    booking_id,
    workshop_id,
    user_id,
    reviewer_name,
    punctuality,
    response_time,
    work_quality,
    kindness,
    trust,
    overall_rating,
    comment
  ) values (
    v_booking.id,
    v_booking.workshop_id,
    v_booking.user_id,
    split_part(v_booking.customer_name, ' ', 1),
    p_punctuality,
    p_response_time,
    p_work_quality,
    p_kindness,
    p_trust,
    v_overall,
    nullif(left(trim(coalesce(p_comment, '')), 200), '')
  )
  returning id into v_review_id;

  select round(avg(r.overall_rating), 2), count(*)::integer
    into v_avg, v_count
  from public.workshop_reviews r
  where r.workshop_id = v_booking.workshop_id;

  update public.workshops w
  set rating_avg = coalesce(v_avg, w.rating_avg),
      review_count = coalesce(v_count, w.review_count)
  where w.id = v_booking.workshop_id;

  return query select v_review_id, v_overall;
end;
$$;

grant execute on function public.submit_workshop_review(bigint, smallint, smallint, smallint, smallint, smallint, text, text) to anon, authenticated;

-- Fetch mechanic component report and review safely by guest_token
create or replace function public.get_booking_report_by_token(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'mechanic_notes', b.mechanic_notes,
        'items', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'component_key', r.component_key,
                'component_label', r.component_label,
                'status', r.status,
                'note', r.note
              )
              order by r.id asc
            )
            from public.booking_component_reports r
            where r.booking_id = b.id
          ),
          '[]'::jsonb
        ),
        'review', (
          select jsonb_build_object(
            'id', rv.id,
            'punctuality', rv.punctuality,
            'response_time', rv.response_time,
            'work_quality', rv.work_quality,
            'kindness', rv.kindness,
            'trust', rv.trust,
            'overall_rating', rv.overall_rating,
            'comment', rv.comment,
            'created_at', rv.created_at
          )
          from public.workshop_reviews rv
          where rv.booking_id = b.id
          limit 1
        )
      )
      from public.bookings b
      where b.guest_token = p_token
        and length(coalesce(p_token, '')) >= 16
      limit 1
    ),
    '{}'::jsonb
  );
$$;

grant execute on function public.get_booking_report_by_token(text) to anon, authenticated;

-- Admin: approve or reject a workshop application
create or replace function public.admin_review_workshop(
  p_workshop_id bigint,
  p_decision text,
  p_reason text default null
)
returns table (
  workshop_id bigint,
  status text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not exists (
    select 1 from public.profiles p
    where p.id = v_uid and p.role = 'admin'
  ) then
    raise exception 'Solo el equipo administrador de icibici puede revisar talleres.' using errcode = '42501';
  end if;

  if p_decision not in ('approved', 'rejected', 'suspended') then
    raise exception 'Decisión inválida.';
  end if;

  update public.workshops w
  set status = p_decision,
      rejection_reason = case
        when p_decision = 'approved' then null
        else nullif(trim(coalesce(p_reason, '')), '')
      end
  where w.id = p_workshop_id;

  if not found then
    raise exception 'No encontramos ese taller.';
  end if;

  return query select p_workshop_id, p_decision;
end;
$$;

revoke all on function public.admin_review_workshop(bigint, text, text) from public, anon;
grant execute on function public.admin_review_workshop(bigint, text, text) to authenticated;
