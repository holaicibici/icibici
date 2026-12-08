-- Phase 3: Workshops, services, schedules, blocked dates, bookings, and atomic RPCs
-- Follows Supabase Postgres best practices: identity PKs, indexed FKs, RLS enabled,
-- (select auth.uid()), explicit roles, and SECURITY DEFINER RPCs with set search_path = ''.

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.workshops (
  id bigint generated always as identity primary key,
  owner_id uuid references public.profiles(id) on delete set null,
  slug text not null unique,
  name text not null,
  commune_slug text not null references public.communes(slug),
  address text not null,
  phone text,
  description text,
  photo_path text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'suspended')),
  supported_bike_types text[] not null default '{}',
  supported_brakes text[] not null default '{"mecanico","hidraulico"}',
  supported_drivetrains text[] not null default '{"mecanica"}',
  supported_brands text[] not null default '{}',
  all_brands boolean not null default true,
  authorized_brands text[] not null default '{}',
  rating_avg numeric(3,2) not null default 0 check (rating_avg >= 0 and rating_avg <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  min_advance_hours smallint not null default 12 check (min_advance_hours >= 0),
  max_daily_bikes smallint not null default 8 check (max_daily_bikes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workshops_owner_id_idx on public.workshops (owner_id);
create index if not exists workshops_commune_slug_idx on public.workshops (commune_slug);
create index if not exists workshops_status_idx on public.workshops (status);
create index if not exists workshops_bike_types_gin_idx on public.workshops using gin (supported_bike_types);
create index if not exists workshops_brakes_gin_idx on public.workshops using gin (supported_brakes);
create index if not exists workshops_drivetrains_gin_idx on public.workshops using gin (supported_drivetrains);

create trigger workshops_set_updated_at
  before update on public.workshops
  for each row execute function private.set_updated_at();

create table if not exists public.workshop_services (
  id bigint generated always as identity primary key,
  workshop_id bigint not null references public.workshops(id) on delete cascade,
  service_slug text not null references public.service_catalog(slug),
  price_clp integer not null check (price_clp > 0),
  estimated_delivery text not null,
  includes_description text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workshop_id, service_slug)
);

create index if not exists workshop_services_workshop_id_idx on public.workshop_services (workshop_id);
create index if not exists workshop_services_service_slug_idx on public.workshop_services (service_slug);

create trigger workshop_services_set_updated_at
  before update on public.workshop_services
  for each row execute function private.set_updated_at();

create table if not exists public.workshop_schedules (
  id bigint generated always as identity primary key,
  workshop_id bigint not null references public.workshops(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  slot_time time not null,
  capacity smallint not null default 2 check (capacity > 0),
  active boolean not null default true,
  unique (workshop_id, day_of_week, slot_time)
);

create index if not exists workshop_schedules_workshop_id_idx on public.workshop_schedules (workshop_id);

create table if not exists public.workshop_blocked_dates (
  id bigint generated always as identity primary key,
  workshop_id bigint not null references public.workshops(id) on delete cascade,
  blocked_date date not null,
  reason text,
  unique (workshop_id, blocked_date)
);

create index if not exists workshop_blocked_dates_workshop_id_idx on public.workshop_blocked_dates (workshop_id);

create table if not exists public.bookings (
  id bigint generated always as identity primary key,
  booking_code text not null unique,
  guest_token text not null unique,
  workshop_id bigint not null references public.workshops(id),
  service_slug text not null references public.service_catalog(slug),
  service_label text not null,
  price_clp integer not null check (price_clp > 0),
  estimated_delivery text not null,
  scheduled_date date not null,
  scheduled_time time not null,
  scheduled_at timestamptz not null,
  user_id uuid references public.profiles(id) on delete set null,
  bike_id bigint references public.bikes(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  preferred_notification_channel text not null default 'email'
    check (preferred_notification_channel in ('email', 'whatsapp', 'both')),
  bike_brand text not null,
  bike_model text,
  bike_type_slug text not null references public.bike_types(slug),
  bike_brake_type text not null default 'no_se'
    check (bike_brake_type in ('mecanico', 'hidraulico', 'no_se')),
  bike_drivetrain_type text not null default 'no_se'
    check (bike_drivetrain_type in ('mecanica', 'electronica', 'no_se')),
  notes text,
  payment_method text not null default 'credito'
    check (payment_method in ('credito', 'debito')),
  payment_status text not null default 'simulated_paid'
    check (payment_status in ('pending', 'simulated_paid', 'paid', 'refunded', 'partial_refund')),
  status text not null default 'confirmed'
    check (status in (
      'confirmed',
      'received',
      'ready_for_pickup',
      'completed',
      'cancelled_by_customer',
      'cancelled_by_workshop',
      'no_show'
    )),
  reschedule_count smallint not null default 0 check (reschedule_count >= 0),
  pickup_qr_code text not null unique,
  cancelled_at timestamptz,
  cancellation_refund_pct smallint check (cancellation_refund_pct is null or (cancellation_refund_pct between 0 and 100)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_user_id_idx on public.bookings (user_id);
create index if not exists bookings_bike_id_idx on public.bookings (bike_id);
create index if not exists bookings_service_slug_idx on public.bookings (service_slug);
create index if not exists bookings_bike_type_slug_idx on public.bookings (bike_type_slug);
create index if not exists bookings_workshop_slot_idx
  on public.bookings (workshop_id, scheduled_date, scheduled_time)
  where status in ('confirmed', 'received', 'ready_for_pickup');

create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Grants & Row Level Security
-- ---------------------------------------------------------------------------

grant select on public.workshops to anon, authenticated;
grant select on public.workshop_services to anon, authenticated;
grant select on public.workshop_schedules to anon, authenticated;
grant select on public.workshop_blocked_dates to anon, authenticated;
grant select on public.bookings to authenticated;

alter table public.workshops enable row level security;
alter table public.workshop_services enable row level security;
alter table public.workshop_schedules enable row level security;
alter table public.workshop_blocked_dates enable row level security;
alter table public.bookings enable row level security;

create policy "Approved workshops are publicly viewable"
  on public.workshops
  for select
  to anon, authenticated
  using (status = 'approved');

create policy "Owners can view their own workshops"
  on public.workshops
  for select
  to authenticated
  using (owner_id = (select auth.uid()));

create policy "Active services of approved workshops are publicly viewable"
  on public.workshop_services
  for select
  to anon, authenticated
  using (
    active = true
    and exists (
      select 1
      from public.workshops w
      where w.id = workshop_id
        and w.status = 'approved'
    )
  );

create policy "Active schedules of approved workshops are publicly viewable"
  on public.workshop_schedules
  for select
  to anon, authenticated
  using (
    active = true
    and exists (
      select 1
      from public.workshops w
      where w.id = workshop_id
        and w.status = 'approved'
    )
  );

create policy "Blocked dates of approved workshops are publicly viewable"
  on public.workshop_blocked_dates
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.workshops w
      where w.id = workshop_id
        and w.status = 'approved'
    )
  );

create policy "Cyclists can view their own bookings"
  on public.bookings
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 3. Atomic RPC Functions (SECURITY DEFINER, set search_path = '')
-- ---------------------------------------------------------------------------

create or replace function public.get_workshop_available_slots(
  p_workshop_id bigint,
  p_days integer default 14
)
returns table (
  slot_date date,
  slot_time time,
  remaining_capacity integer,
  is_available boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_min_advance smallint;
  v_max_daily smallint;
  v_days integer := least(greatest(coalesce(p_days, 14), 1), 30);
  v_today date := (now() at time zone 'America/Santiago')::date;
begin
  select w.min_advance_hours, w.max_daily_bikes
    into v_min_advance, v_max_daily
  from public.workshops w
  where w.id = p_workshop_id
    and w.status = 'approved';

  if not found then
    return;
  end if;

  return query
  with day_series as (
    select (v_today + gs)::date as d
    from generate_series(0, v_days - 1) as gs
  ),
  daily_booked as (
    select b.scheduled_date, count(*)::integer as day_count
    from public.bookings b
    where b.workshop_id = p_workshop_id
      and b.scheduled_date between v_today and (v_today + v_days - 1)
      and b.status in ('confirmed', 'received', 'ready_for_pickup')
    group by b.scheduled_date
  ),
  slot_booked as (
    select b.scheduled_date, b.scheduled_time, count(*)::integer as slot_count
    from public.bookings b
    where b.workshop_id = p_workshop_id
      and b.scheduled_date between v_today and (v_today + v_days - 1)
      and b.status in ('confirmed', 'received', 'ready_for_pickup')
    group by b.scheduled_date, b.scheduled_time
  )
  select
    ds.d as slot_date,
    ws.slot_time,
    greatest(
      0,
      least(
        ws.capacity::integer - coalesce(sb.slot_count, 0),
        v_max_daily::integer - coalesce(db.day_count, 0)
      )
    )::integer as remaining_capacity,
    (
      not exists (
        select 1
        from public.workshop_blocked_dates bd
        where bd.workshop_id = p_workshop_id
          and bd.blocked_date = ds.d
      )
      and ((ds.d + ws.slot_time) at time zone 'America/Santiago')
          >= (now() + make_interval(hours => v_min_advance::integer))
      and least(
        ws.capacity::integer - coalesce(sb.slot_count, 0),
        v_max_daily::integer - coalesce(db.day_count, 0)
      ) > 0
    ) as is_available
  from day_series ds
  join public.workshop_schedules ws
    on ws.workshop_id = p_workshop_id
   and ws.active = true
   and ws.day_of_week = extract(dow from ds.d)::smallint
  left join daily_booked db on db.scheduled_date = ds.d
  left join slot_booked sb
    on sb.scheduled_date = ds.d
   and sb.scheduled_time = ws.slot_time
  order by ds.d asc, ws.slot_time asc;
end;
$$;

grant execute on function public.get_workshop_available_slots(bigint, integer) to anon, authenticated;

create or replace function public.create_booking(
  p_workshop_id bigint,
  p_service_slug text,
  p_scheduled_date date,
  p_scheduled_time time,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_preferred_notification_channel text,
  p_bike_brand text,
  p_bike_model text,
  p_bike_type_slug text,
  p_bike_brake_type text,
  p_bike_drivetrain_type text,
  p_notes text default null,
  p_bike_id bigint default null,
  p_payment_method text default 'credito'
)
returns table (
  booking_id bigint,
  booking_code text,
  guest_token text,
  pickup_qr_code text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workshop public.workshops%rowtype;
  v_service public.workshop_services%rowtype;
  v_service_label text;
  v_schedule_capacity smallint;
  v_day_count integer;
  v_slot_count integer;
  v_scheduled_at timestamptz;
  v_user_id uuid := auth.uid();
  v_verified_bike_id bigint := null;
  v_code text;
  v_token text;
  v_qr text;
  v_booking_id bigint;
  v_channel text := coalesce(nullif(trim(p_preferred_notification_channel), ''), 'email');
  v_brake text := coalesce(nullif(trim(p_bike_brake_type), ''), 'no_se');
  v_drivetrain text := coalesce(nullif(trim(p_bike_drivetrain_type), ''), 'no_se');
  v_payment text := coalesce(nullif(trim(p_payment_method), ''), 'credito');
begin
  -- Lock workshop row to prevent concurrent overbooking
  select * into v_workshop
  from public.workshops
  where id = p_workshop_id
    and status = 'approved'
  for update;

  if not found then
    raise exception 'El taller seleccionado no está disponible.';
  end if;

  -- Validate service offered
  select * into v_service
  from public.workshop_services
  where workshop_id = p_workshop_id
    and service_slug = p_service_slug
    and active = true;

  if not found then
    raise exception 'Este taller no ofrece el servicio seleccionado.';
  end if;

  select label into v_service_label
  from public.service_catalog
  where slug = p_service_slug;

  -- Validate technical compatibility (A2: "no_se" never restricts)
  if not (p_bike_type_slug = any(v_workshop.supported_bike_types)) then
    raise exception 'Este taller no atiende el tipo de bicicleta seleccionado.';
  end if;

  if v_brake <> 'no_se' and not (v_brake = any(v_workshop.supported_brakes)) then
    raise exception 'Este taller no trabaja con ese sistema de frenos.';
  end if;

  if v_drivetrain <> 'no_se' and not (v_drivetrain = any(v_workshop.supported_drivetrains)) then
    raise exception 'Este taller no trabaja con ese tipo de transmisión.';
  end if;

  -- Validate schedule & capacity
  if exists (
    select 1
    from public.workshop_blocked_dates
    where workshop_id = p_workshop_id
      and blocked_date = p_scheduled_date
  ) then
    raise exception 'La fecha seleccionada está bloqueada por el taller.';
  end if;

  select capacity into v_schedule_capacity
  from public.workshop_schedules
  where workshop_id = p_workshop_id
    and day_of_week = extract(dow from p_scheduled_date)::smallint
    and slot_time = p_scheduled_time
    and active = true;

  if not found then
    raise exception 'El bloque horario elegido no corresponde a la agenda del taller.';
  end if;

  v_scheduled_at := (p_scheduled_date + p_scheduled_time) at time zone 'America/Santiago';

  if v_scheduled_at < (now() + make_interval(hours => v_workshop.min_advance_hours::integer)) then
    raise exception 'Debes reservar con al menos % horas de anticipación.', v_workshop.min_advance_hours;
  end if;

  select count(*)::integer into v_day_count
  from public.bookings
  where workshop_id = p_workshop_id
    and scheduled_date = p_scheduled_date
    and status in ('confirmed', 'received', 'ready_for_pickup');

  if v_day_count >= v_workshop.max_daily_bikes then
    raise exception 'El taller completó su cupo diario para esa fecha.';
  end if;

  select count(*)::integer into v_slot_count
  from public.bookings
  where workshop_id = p_workshop_id
    and scheduled_date = p_scheduled_date
    and scheduled_time = p_scheduled_time
    and status in ('confirmed', 'received', 'ready_for_pickup');

  if v_slot_count >= v_schedule_capacity then
    raise exception 'Ese bloque horario ya no tiene cupos disponibles. Elige otro horario.';
  end if;

  -- Verify bike ownership if bike_id was supplied
  if p_bike_id is not null and v_user_id is not null then
    select id into v_verified_bike_id
    from public.bikes
    where id = p_bike_id
      and user_id = v_user_id;
  end if;

  -- Generate unique booking code, QR code, and secure guest token
  v_code := 'IB-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));
  v_qr := v_code || '-RETIRO';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');

  insert into public.bookings (
    booking_code,
    guest_token,
    workshop_id,
    service_slug,
    service_label,
    price_clp,
    estimated_delivery,
    scheduled_date,
    scheduled_time,
    scheduled_at,
    user_id,
    bike_id,
    customer_name,
    customer_email,
    customer_phone,
    preferred_notification_channel,
    bike_brand,
    bike_model,
    bike_type_slug,
    bike_brake_type,
    bike_drivetrain_type,
    notes,
    payment_method,
    payment_status,
    status,
    pickup_qr_code
  ) values (
    v_code,
    v_token,
    p_workshop_id,
    p_service_slug,
    coalesce(v_service_label, p_service_slug),
    v_service.price_clp,
    v_service.estimated_delivery,
    p_scheduled_date,
    p_scheduled_time,
    v_scheduled_at,
    v_user_id,
    v_verified_bike_id,
    trim(p_customer_name),
    lower(trim(p_customer_email)),
    trim(p_customer_phone),
    case when v_channel in ('email', 'whatsapp', 'both') then v_channel else 'email' end,
    trim(p_bike_brand),
    nullif(trim(coalesce(p_bike_model, '')), ''),
    p_bike_type_slug,
    case when v_brake in ('mecanico', 'hidraulico', 'no_se') then v_brake else 'no_se' end,
    case when v_drivetrain in ('mecanica', 'electronica', 'no_se') then v_drivetrain else 'no_se' end,
    nullif(trim(coalesce(p_notes, '')), ''),
    case when v_payment in ('credito', 'debito') then v_payment else 'credito' end,
    'simulated_paid',
    'confirmed',
    v_qr
  )
  returning id into v_booking_id;

  return query select v_booking_id, v_code, v_token, v_qr;
end;
$$;

grant execute on function public.create_booking(
  bigint, text, date, time, text, text, text, text, text, text, text, text, text, text, bigint, text
) to anon, authenticated;

create or replace function public.get_booking_by_token(p_token text)
returns table (
  id bigint,
  booking_code text,
  guest_token text,
  workshop_id bigint,
  workshop_slug text,
  workshop_name text,
  workshop_address text,
  workshop_commune_slug text,
  workshop_phone text,
  service_slug text,
  service_label text,
  price_clp integer,
  estimated_delivery text,
  scheduled_date date,
  scheduled_time time,
  scheduled_at timestamptz,
  user_id uuid,
  customer_name text,
  customer_email text,
  customer_phone text,
  preferred_notification_channel text,
  bike_brand text,
  bike_model text,
  bike_type_slug text,
  bike_brake_type text,
  bike_drivetrain_type text,
  notes text,
  payment_method text,
  payment_status text,
  status text,
  reschedule_count smallint,
  pickup_qr_code text,
  cancelled_at timestamptz,
  cancellation_refund_pct smallint,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    b.id,
    b.booking_code,
    b.guest_token,
    b.workshop_id,
    w.slug as workshop_slug,
    w.name as workshop_name,
    w.address as workshop_address,
    w.commune_slug as workshop_commune_slug,
    w.phone as workshop_phone,
    b.service_slug,
    b.service_label,
    b.price_clp,
    b.estimated_delivery,
    b.scheduled_date,
    b.scheduled_time,
    b.scheduled_at,
    b.user_id,
    b.customer_name,
    b.customer_email,
    b.customer_phone,
    b.preferred_notification_channel,
    b.bike_brand,
    b.bike_model,
    b.bike_type_slug,
    b.bike_brake_type,
    b.bike_drivetrain_type,
    b.notes,
    b.payment_method,
    b.payment_status,
    b.status,
    b.reschedule_count,
    b.pickup_qr_code,
    b.cancelled_at,
    b.cancellation_refund_pct,
    b.created_at
  from public.bookings b
  join public.workshops w on w.id = b.workshop_id
  where b.guest_token = p_token
    and length(coalesce(p_token, '')) >= 16
  limit 1;
$$;

grant execute on function public.get_booking_by_token(text) to anon, authenticated;

create or replace function public.reschedule_booking(
  p_booking_id bigint,
  p_new_date date,
  p_new_time time,
  p_guest_token text default null
)
returns table (
  booking_id bigint,
  scheduled_date date,
  scheduled_time time,
  reschedule_count smallint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_workshop public.workshops%rowtype;
  v_schedule_capacity smallint;
  v_day_count integer;
  v_slot_count integer;
  v_new_scheduled_at timestamptz;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id
    and (
      (auth.uid() is not null and user_id = auth.uid())
      or (p_guest_token is not null and guest_token = p_guest_token)
    )
  for update;

  if not found then
    raise exception 'No encontramos la reserva o no tienes permisos para modificarla.';
  end if;

  if v_booking.status <> 'confirmed' then
    raise exception 'Solo se pueden reagendar reservas en estado confirmado.';
  end if;

  if v_booking.reschedule_count >= 1 then
    raise exception 'Ya utilizaste tu único reagendamiento sin costo para esta reserva.';
  end if;

  if v_booking.scheduled_at < (now() + interval '24 hours') then
    raise exception 'El reagendamiento sin costo está disponible hasta 24 horas antes de tu hora agendada.';
  end if;

  if v_booking.scheduled_date = p_new_date and v_booking.scheduled_time = p_new_time then
    raise exception 'Selecciona un día u horario distinto al actual.';
  end if;

  select * into v_workshop
  from public.workshops
  where id = v_booking.workshop_id
    and status = 'approved'
  for update;

  if not found then
    raise exception 'El taller no está disponible en este momento.';
  end if;

  if exists (
    select 1
    from public.workshop_blocked_dates
    where workshop_id = v_booking.workshop_id
      and blocked_date = p_new_date
  ) then
    raise exception 'La nueva fecha seleccionada está bloqueada por el taller.';
  end if;

  select capacity into v_schedule_capacity
  from public.workshop_schedules
  where workshop_id = v_booking.workshop_id
    and day_of_week = extract(dow from p_new_date)::smallint
    and slot_time = p_new_time
    and active = true;

  if not found then
    raise exception 'El nuevo bloque horario no está habilitado por el taller.';
  end if;

  v_new_scheduled_at := (p_new_date + p_new_time) at time zone 'America/Santiago';

  if v_new_scheduled_at < (now() + make_interval(hours => v_workshop.min_advance_hours::integer)) then
    raise exception 'El nuevo horario debe tener al menos % horas de anticipación.', v_workshop.min_advance_hours;
  end if;

  select count(*)::integer into v_day_count
  from public.bookings
  where workshop_id = v_booking.workshop_id
    and scheduled_date = p_new_date
    and id <> v_booking.id
    and status in ('confirmed', 'received', 'ready_for_pickup');

  if v_day_count >= v_workshop.max_daily_bikes then
    raise exception 'El taller completó su cupo diario para esa nueva fecha.';
  end if;

  select count(*)::integer into v_slot_count
  from public.bookings
  where workshop_id = v_booking.workshop_id
    and scheduled_date = p_new_date
    and scheduled_time = p_new_time
    and id <> v_booking.id
    and status in ('confirmed', 'received', 'ready_for_pickup');

  if v_slot_count >= v_schedule_capacity then
    raise exception 'Ese bloque horario ya no tiene cupos disponibles.';
  end if;

  update public.bookings
  set scheduled_date = p_new_date,
      scheduled_time = p_new_time,
      scheduled_at = v_new_scheduled_at,
      reschedule_count = v_booking.reschedule_count + 1
  where id = v_booking.id;

  return query
  select v_booking.id, p_new_date, p_new_time, (v_booking.reschedule_count + 1)::smallint;
end;
$$;

grant execute on function public.reschedule_booking(bigint, date, time, text) to anon, authenticated;

create or replace function public.cancel_booking(
  p_booking_id bigint,
  p_guest_token text default null
)
returns table (
  booking_id bigint,
  status text,
  refund_pct smallint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking public.bookings%rowtype;
  v_refund smallint;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id
    and (
      (auth.uid() is not null and user_id = auth.uid())
      or (p_guest_token is not null and guest_token = p_guest_token)
    )
  for update;

  if not found then
    raise exception 'No encontramos la reserva o no tienes permisos para cancelarla.';
  end if;

  if v_booking.status <> 'confirmed' then
    raise exception 'Esta reserva ya no puede cancelarse.';
  end if;

  if v_booking.scheduled_at >= (now() + interval '24 hours') then
    v_refund := 100;
  else
    v_refund := 50;
  end if;

  update public.bookings
  set status = 'cancelled_by_customer',
      cancelled_at = now(),
      cancellation_refund_pct = v_refund,
      payment_status = case when v_refund = 100 then 'refunded' else 'partial_refund' end
  where id = v_booking.id;

  return query select v_booking.id, 'cancelled_by_customer'::text, v_refund;
end;
$$;

grant execute on function public.cancel_booking(bigint, text) to anon, authenticated;

create or replace function public.claim_guest_booking(p_guest_token text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_updated integer;
begin
  if v_uid is null then
    return false;
  end if;

  update public.bookings
  set user_id = v_uid
  where guest_token = p_guest_token
    and user_id is null;

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

grant execute on function public.claim_guest_booking(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Seed 6 approved Santiago workshops, services, and weekly schedules
-- ---------------------------------------------------------------------------

insert into public.workshops (
  slug, name, commune_slug, address, phone, description, photo_path,
  status, supported_bike_types, supported_brakes, supported_drivetrains,
  all_brands, authorized_brands, rating_avg, review_count, min_advance_hours, max_daily_bikes
) values
  (
    'taller-los-leones',
    'Taller Los Leones',
    'providencia',
    'Av. Los Leones 1420, Providencia',
    '+56 9 8412 3300',
    'Especialistas en bicicletas de ruta, gravel, urbanas y eléctricas con banco hidráulico y diagnóstico de transmisión electrónica.',
    '/images/eval-puntualidad.jpg',
    'approved',
    array['urbana','ruta','gravel','mtb','electrica'],
    array['mecanico','hidraulico'],
    array['mecanica','electronica'],
    true,
    array['Specialized','Trek'],
    4.90,
    42,
    12,
    10
  ),
  (
    'ciclo-nunoa-pro',
    'Ciclo Ñuñoa Pro',
    'nunoa',
    'Av. Irarrázaval 3180, Ñuñoa',
    '+56 9 7731 4490',
    'Taller de barrio enfocado en bicicletas urbanas, MTB y gravel, con atención rápida el mismo día en frenos y ruedas.',
    '/images/eval-respuesta.jpg',
    'approved',
    array['urbana','mtb','gravel','electrica'],
    array['mecanico','hidraulico'],
    array['mecanica'],
    true,
    array['Giant','Oxford'],
    4.80,
    31,
    6,
    8
  ),
  (
    'taller-cordillera-bikes',
    'Taller Cordillera Bikes',
    'las-condes',
    'Av. Apoquindo 4920, Las Condes',
    '+56 9 9120 8840',
    'Servicio técnico integral para ruta, triatlón, gravel y MTB de alto rendimiento. Ajuste electrónico Di2 / AXS y suspensiones.',
    '/images/eval-trabajo.jpg',
    'approved',
    array['ruta','gravel','mtb','triatlon'],
    array['mecanico','hidraulico'],
    array['mecanica','electronica'],
    true,
    array['Scott','Cannondale','Specialized'],
    4.95,
    56,
    12,
    12
  ),
  (
    'bicicentro-taller',
    'BiciCentro Taller',
    'santiago-centro',
    'Av. Portugal 512, Santiago Centro',
    '+56 9 6520 1190',
    'Mantención ágil para ciclistas urbanos y repartidores. Cambios de neumáticos, centrado de ruedas y frenos mecánicos e hidráulicos.',
    '/images/eval-amabilidad.jpg',
    'approved',
    array['urbana','ruta','mtb','electrica'],
    array['mecanico','hidraulico'],
    array['mecanica'],
    true,
    array['Oxford','Trek'],
    4.70,
    24,
    4,
    10
  ),
  (
    'vitacura-velo-service',
    'Vitacura Velo Service',
    'vitacura',
    'Av. Vitacura 6240, Vitacura',
    '+56 9 8844 7710',
    'Taller boutique especializado en ruta, triatlón y gravel con calibración electrónica, purga hidráulica y mantención de precisión.',
    '/images/eval-confianza.jpg',
    'approved',
    array['ruta','gravel','triatlon','urbana'],
    array['hidraulico','mecanico'],
    array['mecanica','electronica'],
    true,
    array['Specialized','Cannondale'],
    4.92,
    38,
    12,
    8
  ),
  (
    'pedal-la-reina',
    'Pedal La Reina',
    'la-reina',
    'Av. Larraín 6690, La Reina',
    '+56 9 7300 5588',
    'Especialistas en MTB, enduro, suspensión y bicicletas familiares a los pies del Parque Mahuida.',
    '/images/athlete-cycling.jpg',
    'approved',
    array['mtb','gravel','urbana','electrica'],
    array['mecanico','hidraulico'],
    array['mecanica','electronica'],
    true,
    array['Trek','Giant','Scott'],
    4.85,
    29,
    12,
    8
  )
on conflict (slug) do nothing;

-- Seed workshop services across all 6 workshops
insert into public.workshop_services (workshop_id, service_slug, price_clp, estimated_delivery, includes_description)
select w.id, s.service_slug, s.price_clp, s.estimated_delivery, s.includes_description
from public.workshops w
join (
  values
    ('taller-los-leones', 'mantencion-general', 49900, '24 horas', 'Limpieza de transmisión, lubricación, ajuste de cambios y frenos, centrado básico y torque general.'),
    ('taller-los-leones', 'revision-y-diagnostico', 14900, 'En el día', 'Inspección de seguridad, medición de cadena, desgaste de pastillas y presupuesto cerrado.'),
    ('taller-los-leones', 'revision-de-frenos', 18900, 'En el día', 'Centrado de calipers, limpieza de discos y regulación de recorrido.'),
    ('taller-los-leones', 'purga-de-frenos-hidraulicos', 26900, '24 horas', 'Purga completa delantera y trasera con fluido mineral o DOT según fabricante.'),
    ('taller-los-leones', 'ajuste-de-cambios', 16900, 'En el día', 'Calibración de desviadores mecánicos o electrónicos y revisión de fusible.'),
    ('taller-los-leones', 'cambio-de-cadena', 15900, 'En el día', 'Instalación de cadena nueva (mano de obra), corte a medida y lubricación.'),
    ('taller-los-leones', 'cambio-de-neumatico-o-camara', 9900, 'En el día', 'Desmontaje, revisión de fondo de llanta, montaje y presión recomendada.'),
    ('taller-los-leones', 'centrado-de-rueda', 17900, '24 horas', 'Centrado lateral y radial en centrador profesional y tensión de rayos.'),
    ('taller-los-leones', 'cambio-de-rueda', 12900, 'En el día', 'Montaje de rueda, ajuste de freno y alineación de transmisión.'),

    ('ciclo-nunoa-pro', 'mantencion-general', 42900, '24 horas', 'Lavado completo, engrase de transmisión, ajuste de frenos y cambios, revisión de aprietes.'),
    ('ciclo-nunoa-pro', 'revision-y-diagnostico', 12900, 'En el día', 'Chequeo de frenos, transmisión, ruedas y estado de piezas.'),
    ('ciclo-nunoa-pro', 'revision-de-frenos', 15900, 'En el día', 'Regulación de zapatas o discos y verificación de pastillas.'),
    ('ciclo-nunoa-pro', 'purga-de-frenos-hidraulicos', 24900, '24 horas', 'Renovación de aceite hidráulico y sangrado de circuito.'),
    ('ciclo-nunoa-pro', 'ajuste-de-cambios', 14900, 'En el día', 'Tensión de piola, topes y sincronización de cambios.'),
    ('ciclo-nunoa-pro', 'cambio-de-cadena', 13900, 'En el día', 'Reemplazo de cadena y medición de desgaste en piñón.'),
    ('ciclo-nunoa-pro', 'cambio-de-neumatico-o-camara', 8900, 'En el día', 'Cambio de cámara o neumático más revisión de presión.'),
    ('ciclo-nunoa-pro', 'centrado-de-rueda', 15900, '24 horas', 'Tensión uniforme de rayos y alineación de llanta.'),
    ('ciclo-nunoa-pro', 'servicio-de-suspension', 54900, '48 horas', 'Servicio básico de botellas, limpieza de retenes y cambio de aceite.'),

    ('taller-cordillera-bikes', 'mantencion-general', 54900, '24 horas', 'Mantención integral pro: limpieza ultrasónica de transmisión, ajuste de cambios y frenos, chequeo de torque.'),
    ('taller-cordillera-bikes', 'revision-y-diagnostico', 16900, 'En el día', 'Diagnóstico completo de cuadro, transmisión electrónica/mecánica y frenos.'),
    ('taller-cordillera-bikes', 'revision-de-frenos', 19900, 'En el día', 'Ajuste fino de frenos hidráulicos o de ruta y descontaminación de rotores.'),
    ('taller-cordillera-bikes', 'purga-de-frenos-hidraulicos', 29900, '24 horas', 'Purga doble con aceite original Shimano/SRAM y limpieza de pistones.'),
    ('taller-cordillera-bikes', 'ajuste-de-cambios', 18900, 'En el día', 'Ajuste fino mecánico o electrónico Di2 / AXS y alineación de pata.'),
    ('taller-cordillera-bikes', 'cambio-de-cadena', 16900, 'En el día', 'Reemplazo de cadena, medición de cassette y lubricación con cera.'),
    ('taller-cordillera-bikes', 'centrado-de-rueda', 19900, '24 horas', 'Centrado de precisión para llantas de aluminio o carbono.'),
    ('taller-cordillera-bikes', 'cambio-de-rueda', 14900, 'En el día', 'Instalación de rueda con transferencia de cassette y disco.'),
    ('taller-cordillera-bikes', 'servicio-de-suspension', 64900, '48 horas', 'Mantención de 50 h en horquilla RockShox o Fox (mano de obra y fluidos).'),

    ('bicicentro-taller', 'mantencion-general', 38900, '24 horas', 'Limpieza, lubricación, regulación de frenos y cambios, y revisión de seguridad urbana.'),
    ('bicicentro-taller', 'revision-y-diagnostico', 10900, 'En el día', 'Evaluación rápida de seguridad y piezas con informe al instante.'),
    ('bicicentro-taller', 'revision-de-frenos', 13900, 'En el día', 'Regulación de frenos V-brake o disco y verificación de desgaste.'),
    ('bicicentro-taller', 'ajuste-de-cambios', 12900, 'En el día', 'Regulación de cambios traseros y delanteros.'),
    ('bicicentro-taller', 'cambio-de-cadena', 11900, 'En el día', 'Montaje de cadena nueva y lubricación.'),
    ('bicicentro-taller', 'cambio-de-neumatico-o-camara', 7900, 'En el día', 'Cambio rápido de cámara o neumático en el día.'),
    ('bicicentro-taller', 'centrado-de-rueda', 13900, '24 horas', 'Corrección lateral y ajuste de rayos.'),
    ('bicicentro-taller', 'cambio-de-rueda', 10900, 'En el día', 'Instalación de rueda y calibración de freno.'),

    ('vitacura-velo-service', 'mantencion-general', 56900, '24 horas', 'Mantención de precisión para ruta, gravel y triatlón con pauta detallada de componentes.'),
    ('vitacura-velo-service', 'revision-y-diagnostico', 17900, 'En el día', 'Inspección técnica integral pre-competencia o viaje.'),
    ('vitacura-velo-service', 'revision-de-frenos', 20900, 'En el día', 'Alineación de calipers, limpieza de discos y chequeo de pastillas.'),
    ('vitacura-velo-service', 'purga-de-frenos-hidraulicos', 31900, '24 horas', 'Purga completa con fluido original y prueba de presión.'),
    ('vitacura-velo-service', 'ajuste-de-cambios', 19900, 'En el día', 'Sincronización mecánica o electrónica y actualización de firmware.'),
    ('vitacura-velo-service', 'cambio-de-cadena', 17900, 'En el día', 'Instalación de cadena y lubricación de alto rendimiento.'),
    ('vitacura-velo-service', 'cambio-de-neumatico-o-camara', 11900, 'En el día', 'Montaje de cámara o neumático tubeless ready.'),
    ('vitacura-velo-service', 'centrado-de-rueda', 21900, '24 horas', 'Centrado de alta precisión y tensiómetro.'),

    ('pedal-la-reina', 'mantencion-general', 46900, '24 horas', 'Mantención pensada para cerro y uso diario: transmisión, frenos, pivotes y torque.'),
    ('pedal-la-reina', 'revision-y-diagnostico', 13900, 'En el día', 'Revisión completa de transmisión, frenos y suspensión.'),
    ('pedal-la-reina', 'revision-de-frenos', 16900, 'En el día', 'Regulación de disco y revisión de pastillas metálicas u orgánicas.'),
    ('pedal-la-reina', 'purga-de-frenos-hidraulicos', 25900, '24 horas', 'Purga delantera y trasera para descenso seguro.'),
    ('pedal-la-reina', 'ajuste-de-cambios', 15900, 'En el día', 'Calibración de transmisión 1x11/1x12 y revisión de pata.'),
    ('pedal-la-reina', 'cambio-de-cadena', 14900, 'En el día', 'Cambio de cadena y medición de desgaste.'),
    ('pedal-la-reina', 'cambio-de-neumatico-o-camara', 9500, 'En el día', 'Montaje de neumático MTB o cámara con revisión de sellante.'),
    ('pedal-la-reina', 'centrado-de-rueda', 16900, '24 horas', 'Centrado y ajuste de tensión de rayos.'),
    ('pedal-la-reina', 'cambio-de-rueda', 12900, 'En el día', 'Montaje completo de rueda con ajuste de disco.'),
    ('pedal-la-reina', 'servicio-de-suspension', 59900, '48 horas', 'Mantención de botellas, aceite y revisión de retenes en horquilla.')
) as s(workshop_slug, service_slug, price_clp, estimated_delivery, includes_description)
  on w.slug = s.workshop_slug
on conflict (workshop_id, service_slug) do nothing;

-- Seed weekly reception schedules (Monday=1 to Saturday=6)
insert into public.workshop_schedules (workshop_id, day_of_week, slot_time, capacity, active)
select w.id, d.dow, t.slot_time, 2, true
from public.workshops w
cross join (values (1), (2), (3), (4), (5), (6)) as d(dow)
cross join (
  values
    ('09:30'::time),
    ('11:30'::time),
    ('15:00'::time),
    ('17:00'::time)
) as t(slot_time)
where not (d.dow = 6 and t.slot_time >= '15:00'::time)
on conflict (workshop_id, day_of_week, slot_time) do nothing;
