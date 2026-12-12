-- Phase 5: Mercado Pago Split directo, Notification Logs (Resend + WhatsApp),
-- and Cron jobs (24h reminders + expired pending payment cleanup).
-- Local-first migration (apply to Cloud only upon explicit user approval).

-- ---------------------------------------------------------------------------
-- 1. Workshops Mercado Pago connection columns & trigger protection
-- ---------------------------------------------------------------------------

alter table public.workshops
  add column if not exists mp_connected boolean not null default false,
  add column if not exists mp_account_id text,
  add column if not exists mp_connected_at timestamptz,
  add column if not exists mp_live_mode boolean not null default false;

create or replace function private.protect_workshop_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if not private.is_active_admin((select auth.uid())) then
      if new.status is distinct from old.status
         or new.rating_avg is distinct from old.rating_avg
         or new.review_count is distinct from old.review_count
         or new.rejection_reason is distinct from old.rejection_reason
         or new.commission_rate_pct is distinct from old.commission_rate_pct
         or new.is_featured is distinct from old.is_featured
         or new.mp_connected is distinct from old.mp_connected
         or new.mp_account_id is distinct from old.mp_account_id
         or new.mp_connected_at is distinct from old.mp_connected_at
         or new.mp_live_mode is distinct from old.mp_live_mode then
        raise exception 'No tienes permisos para modificar el estado, comisión, reputación o vinculación de pago del taller.' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Private workshop Mercado Pago OAuth credentials (never exposed to PostgREST)
-- ---------------------------------------------------------------------------

create table if not exists private.workshop_mp_credentials (
  workshop_id bigint primary key references public.workshops(id) on delete cascade,
  mp_user_id text not null,
  access_token text not null,
  refresh_token text,
  public_key text,
  live_mode boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table private.workshop_mp_credentials enable row level security;
revoke all on table private.workshop_mp_credentials from public, anon, authenticated;

drop trigger if exists workshop_mp_credentials_set_updated_at on private.workshop_mp_credentials;
create trigger workshop_mp_credentials_set_updated_at
  before update on private.workshop_mp_credentials
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Bookings payment / cron columns, relaxed constraints & partial indexes
-- ---------------------------------------------------------------------------

alter table public.bookings
  drop constraint if exists bookings_price_clp_check;
alter table public.bookings
  add constraint bookings_price_clp_check check (price_clp >= 0);

alter table public.bookings
  drop constraint if exists bookings_payment_status_check;
alter table public.bookings
  add constraint bookings_payment_status_check
  check (payment_status in ('pending', 'simulated_paid', 'paid', 'refunded', 'partial_refund', 'failed', 'expired'));

alter table public.bookings
  drop constraint if exists bookings_status_check;
alter table public.bookings
  add constraint bookings_status_check
  check (status in (
    'pending_payment',
    'confirmed',
    'received',
    'ready_for_pickup',
    'completed',
    'cancelled_by_customer',
    'cancelled_by_workshop',
    'no_show',
    'expired'
  ));

alter table public.bookings
  add column if not exists mp_preference_id text,
  add column if not exists mp_payment_id text,
  add column if not exists mp_payment_status text,
  add column if not exists mp_init_point text,
  add column if not exists mp_refund_id text,
  add column if not exists mp_refunded_amount_clp integer not null default 0,
  add column if not exists payment_expires_at timestamptz,
  add column if not exists reminder_24h_sent_at timestamptz;

create index if not exists bookings_mp_payment_id_idx
  on public.bookings (mp_payment_id)
  where mp_payment_id is not null;

create index if not exists bookings_pending_payment_expiry_idx
  on public.bookings (payment_expires_at)
  where status = 'pending_payment' and payment_status = 'pending';

create index if not exists bookings_reminder_24h_idx
  on public.bookings (scheduled_at)
  where status = 'confirmed' and reminder_24h_sent_at is null;

drop index if exists public.bookings_workshop_slot_idx;
create index if not exists bookings_workshop_slot_idx
  on public.bookings (workshop_id, scheduled_date, scheduled_time)
  where status in ('pending_payment', 'confirmed', 'received', 'ready_for_pickup');

-- ---------------------------------------------------------------------------
-- 4. Webhook idempotency & notification logs (server / service_role only)
-- ---------------------------------------------------------------------------

create table if not exists public.payment_webhook_events (
  id bigint generated always as identity primary key,
  provider text not null default 'mercadopago',
  event_key text not null unique,
  topic text not null,
  external_id text not null,
  booking_id bigint references public.bookings(id) on delete set null,
  status text not null default 'received' check (status in ('received', 'processed', 'ignored', 'failed')),
  payload jsonb not null default '{}'::jsonb,
  error_message text,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists payment_webhook_events_booking_id_idx
  on public.payment_webhook_events (booking_id);

alter table public.payment_webhook_events enable row level security;
revoke all on table public.payment_webhook_events from public, anon, authenticated;
grant select, insert, update, delete on table public.payment_webhook_events to service_role;

create table if not exists public.notification_logs (
  id bigint generated always as identity primary key,
  booking_id bigint references public.bookings(id) on delete set null,
  channel text not null check (channel in ('email', 'whatsapp')),
  event_type text not null,
  recipient text not null,
  status text not null check (status in ('sent', 'skipped', 'failed')),
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists notification_logs_booking_id_idx
  on public.notification_logs (booking_id);

alter table public.notification_logs enable row level security;
revoke all on table public.notification_logs from public, anon, authenticated;
grant select, insert, update, delete on table public.notification_logs to service_role;

-- ---------------------------------------------------------------------------
-- 5. Updated public RPCs (slot holds, 18-arg create_booking, token read, cancel)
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
#variable_conflict use_column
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
      and (
        b.status in ('confirmed', 'received', 'ready_for_pickup')
        or (
          b.status = 'pending_payment'
          and (b.payment_expires_at is null or b.payment_expires_at > now())
        )
      )
    group by b.scheduled_date
  ),
  slot_booked as (
    select b.scheduled_date, b.scheduled_time, count(*)::integer as slot_count
    from public.bookings b
    where b.workshop_id = p_workshop_id
      and b.scheduled_date between v_today and (v_today + v_days - 1)
      and (
        b.status in ('confirmed', 'received', 'ready_for_pickup')
        or (
          b.status = 'pending_payment'
          and (b.payment_expires_at is null or b.payment_expires_at > now())
        )
      )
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

drop function if exists public.create_booking(
  bigint, text, date, time, text, text, text, text, text, text, text, text, text, text, bigint, text, text
);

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
  p_payment_method text default 'credito',
  p_coupon_code text default null,
  p_initial_payment_status text default 'simulated_paid'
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
#variable_conflict use_column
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
  v_clean_coupon text := nullif(upper(trim(coalesce(p_coupon_code, ''))), '');
  v_coupon public.coupons%rowtype;
  v_discount_clp integer := 0;
  v_final_price integer := 0;
  v_applied_coupon text := null;
  v_platform_fee_clp integer := 0;
  v_payment_status text := 'simulated_paid';
  v_booking_status text := 'confirmed';
  v_payment_expires_at timestamptz := null;
begin
  -- Block suspended users from creating new bookings
  if v_user_id is not null and exists (
    select 1 from public.profiles p
    where p.id = v_user_id and p.is_suspended = true
  ) then
    raise exception 'Tu cuenta se encuentra suspendida y no puede realizar nuevas reservas.';
  end if;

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
    and (
      status in ('confirmed', 'received', 'ready_for_pickup')
      or (
        status = 'pending_payment'
        and (payment_expires_at is null or payment_expires_at > now())
      )
    );

  if v_day_count >= v_workshop.max_daily_bikes then
    raise exception 'El taller completó su cupo diario para esa fecha.';
  end if;

  select count(*)::integer into v_slot_count
  from public.bookings
  where workshop_id = p_workshop_id
    and scheduled_date = p_scheduled_date
    and scheduled_time = p_scheduled_time
    and (
      status in ('confirmed', 'received', 'ready_for_pickup')
      or (
        status = 'pending_payment'
        and (payment_expires_at is null or payment_expires_at > now())
      )
    );

  if v_slot_count >= v_schedule_capacity then
    raise exception 'Ese bloque horario ya no tiene cupos disponibles. Elige otro horario.';
  end if;

  -- Validate & apply coupon atomically if supplied
  v_final_price := v_service.price_clp;
  if v_clean_coupon is not null then
    select * into v_coupon
    from public.coupons c
    where upper(c.code) = v_clean_coupon
    for update;

    if not found or v_coupon.active = false then
      raise exception 'El cupón ingresado no existe o no está activo.';
    end if;

    if v_coupon.expires_at is not null and v_coupon.expires_at <= now() then
      raise exception 'El cupón ingresado ya venció.';
    end if;

    if v_coupon.max_uses is not null and v_coupon.uses_count >= v_coupon.max_uses then
      raise exception 'El cupón ingresado alcanzó su límite de usos.';
    end if;

    if v_coupon.workshop_id is not null and v_coupon.workshop_id <> p_workshop_id then
      raise exception 'Este cupón no aplica para el taller seleccionado.';
    end if;

    if v_service.price_clp < v_coupon.min_booking_clp then
      raise exception 'El monto del servicio no alcanza el mínimo requerido para usar este cupón.';
    end if;

    if v_coupon.discount_type = 'percentage' then
      v_discount_clp := least(v_service.price_clp, round(v_service.price_clp * v_coupon.discount_value / 100.0)::integer);
    else
      v_discount_clp := least(v_service.price_clp, v_coupon.discount_value);
    end if;

    v_final_price := greatest(0, v_service.price_clp - v_discount_clp);
    v_applied_coupon := v_coupon.code;

    update public.coupons c
    set uses_count = c.uses_count + 1
    where c.id = v_coupon.id;
  end if;

  v_platform_fee_clp := round(v_final_price * v_workshop.commission_rate_pct / 100.0)::integer;

  if p_initial_payment_status = 'pending' and v_final_price > 0 then
    v_payment_status := 'pending';
    v_booking_status := 'pending_payment';
    v_payment_expires_at := now() + interval '30 minutes';
  else
    v_payment_status := 'simulated_paid';
    v_booking_status := 'confirmed';
    v_payment_expires_at := null;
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
    original_price_clp,
    discount_clp,
    coupon_code,
    price_clp,
    platform_fee_clp,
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
    payment_expires_at,
    pickup_qr_code
  ) values (
    v_code,
    v_token,
    p_workshop_id,
    p_service_slug,
    coalesce(v_service_label, p_service_slug),
    v_service.price_clp,
    v_discount_clp,
    v_applied_coupon,
    v_final_price,
    v_platform_fee_clp,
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
    v_payment_status,
    v_booking_status,
    v_payment_expires_at,
    v_qr
  )
  returning id into v_booking_id;

  return query select v_booking_id, v_code, v_token, v_qr;
end;
$$;

grant execute on function public.create_booking(
  bigint, text, date, time, text, text, text, text, text, text, text, text, text, text, bigint, text, text, text
) to anon, authenticated;

drop function if exists public.get_booking_by_token(text);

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
  created_at timestamptz,
  mp_init_point text,
  mp_payment_status text,
  payment_expires_at timestamptz,
  platform_fee_clp integer,
  original_price_clp integer,
  discount_clp integer,
  coupon_code text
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
    b.created_at,
    b.mp_init_point,
    b.mp_payment_status,
    b.payment_expires_at,
    b.platform_fee_clp,
    b.original_price_clp,
    b.discount_clp,
    b.coupon_code
  from public.bookings b
  join public.workshops w on w.id = b.workshop_id
  where b.guest_token = p_token
    and length(coalesce(p_token, '')) >= 16
  limit 1;
$$;

grant execute on function public.get_booking_by_token(text) to anon, authenticated;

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
#variable_conflict use_column
declare
  v_booking public.bookings%rowtype;
  v_refund smallint;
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
    raise exception 'No encontramos la reserva o no tienes permisos para cancelarla.';
  end if;

  if v_booking.status not in ('confirmed', 'pending_payment') then
    raise exception 'Esta reserva ya no puede cancelarse.';
  end if;

  if v_booking.status = 'pending_payment' then
    v_refund := 0;

    update public.bookings b
    set status = 'cancelled_by_customer',
        cancelled_at = now(),
        cancellation_refund_pct = 0,
        payment_status = 'expired'
    where b.id = v_booking.id;

    if v_booking.coupon_code is not null then
      update public.coupons c
      set uses_count = greatest(0, c.uses_count - 1)
      where upper(c.code) = upper(v_booking.coupon_code);
    end if;

    return query select v_booking.id, 'cancelled_by_customer'::text, v_refund;
  end if;

  if v_booking.scheduled_at >= (now() + interval '24 hours') then
    v_refund := 100;
  else
    v_refund := 50;
  end if;

  update public.bookings b
  set status = 'cancelled_by_customer',
      cancelled_at = now(),
      cancellation_refund_pct = v_refund,
      payment_status = case when v_refund = 100 then 'refunded' else 'partial_refund' end
  where b.id = v_booking.id;

  return query select v_booking.id, 'cancelled_by_customer'::text, v_refund;
end;
$$;

grant execute on function public.cancel_booking(bigint, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Service-role-only RPCs for Mercado Pago OAuth & Cron jobs
-- ---------------------------------------------------------------------------

create or replace function public.service_upsert_workshop_mp_credentials(
  p_workshop_id bigint,
  p_mp_user_id text,
  p_access_token text,
  p_refresh_token text default null,
  p_public_key text default null,
  p_live_mode boolean default false,
  p_expires_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.workshop_mp_credentials (
    workshop_id,
    mp_user_id,
    access_token,
    refresh_token,
    public_key,
    live_mode,
    expires_at
  ) values (
    p_workshop_id,
    p_mp_user_id,
    p_access_token,
    p_refresh_token,
    p_public_key,
    coalesce(p_live_mode, false),
    p_expires_at
  )
  on conflict (workshop_id) do update
  set mp_user_id = excluded.mp_user_id,
      access_token = excluded.access_token,
      refresh_token = coalesce(excluded.refresh_token, private.workshop_mp_credentials.refresh_token),
      public_key = coalesce(excluded.public_key, private.workshop_mp_credentials.public_key),
      live_mode = excluded.live_mode,
      expires_at = excluded.expires_at,
      updated_at = now();

  update public.workshops w
  set mp_connected = true,
      mp_account_id = p_mp_user_id,
      mp_connected_at = coalesce(w.mp_connected_at, now()),
      mp_live_mode = coalesce(p_live_mode, false)
  where w.id = p_workshop_id;
end;
$$;

revoke all on function public.service_upsert_workshop_mp_credentials(bigint, text, text, text, text, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.service_upsert_workshop_mp_credentials(bigint, text, text, text, text, boolean, timestamptz) to service_role;

create or replace function public.service_get_workshop_mp_credentials(
  p_workshop_id bigint
)
returns table (
  workshop_id bigint,
  mp_user_id text,
  access_token text,
  refresh_token text,
  public_key text,
  live_mode boolean,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.workshop_id,
    c.mp_user_id,
    c.access_token,
    c.refresh_token,
    c.public_key,
    c.live_mode,
    c.expires_at
  from private.workshop_mp_credentials c
  where c.workshop_id = p_workshop_id
  limit 1;
$$;

revoke all on function public.service_get_workshop_mp_credentials(bigint) from public, anon, authenticated;
grant execute on function public.service_get_workshop_mp_credentials(bigint) to service_role;

create or replace function public.service_disconnect_workshop_mp(
  p_workshop_id bigint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.workshop_mp_credentials
  where workshop_id = p_workshop_id;

  update public.workshops w
  set mp_connected = false,
      mp_account_id = null,
      mp_connected_at = null,
      mp_live_mode = false
  where w.id = p_workshop_id;
end;
$$;

revoke all on function public.service_disconnect_workshop_mp(bigint) from public, anon, authenticated;
grant execute on function public.service_disconnect_workshop_mp(bigint) to service_role;

create or replace function public.expire_pending_bookings()
returns table (
  booking_id bigint,
  booking_code text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_row record;
begin
  for v_row in
    select b.id, b.booking_code, b.coupon_code
    from public.bookings b
    where b.status = 'pending_payment'
      and b.payment_status = 'pending'
      and b.payment_expires_at is not null
      and b.payment_expires_at <= now()
    for update skip locked
  loop
    update public.bookings b
    set status = 'expired',
        payment_status = 'expired',
        cancelled_at = coalesce(b.cancelled_at, now())
    where b.id = v_row.id;

    if v_row.coupon_code is not null then
      update public.coupons c
      set uses_count = greatest(0, c.uses_count - 1)
      where upper(c.code) = upper(v_row.coupon_code);
    end if;

    booking_id := v_row.id;
    booking_code := v_row.booking_code;
    return next;
  end loop;
end;
$$;

revoke all on function public.expire_pending_bookings() from public, anon, authenticated;
grant execute on function public.expire_pending_bookings() to service_role;
