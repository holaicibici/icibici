-- Phase 4.5: Superadmin Control Center (/admin), Coupons, Review Moderation,
-- User Suspension & Role Management, Booking Intervention & Audit Log.
-- Local-first migration (apply to Cloud only upon explicit user approval).

-- ---------------------------------------------------------------------------
-- 1. Schema additions & new tables
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspended_reason text,
  add column if not exists suspended_at timestamptz;

alter table public.workshops
  add column if not exists commission_rate_pct numeric(5,2) not null default 12.00
    check (commission_rate_pct >= 0 and commission_rate_pct <= 50),
  add column if not exists is_featured boolean not null default false;

create table if not exists public.coupons (
  id bigint generated always as identity primary key,
  code text not null unique check (char_length(code) between 3 and 32),
  description text,
  discount_type text not null check (discount_type in ('percentage', 'fixed_clp')),
  discount_value integer not null check (discount_value > 0),
  min_booking_clp integer not null default 0 check (min_booking_clp >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  workshop_id bigint references public.workshops(id) on delete cascade,
  active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_percentage_cap check (
    discount_type <> 'percentage' or discount_value <= 100
  )
);

create index if not exists coupons_workshop_id_idx
  on public.coupons (workshop_id);

drop trigger if exists coupons_set_updated_at on public.coupons;
create trigger coupons_set_updated_at
  before update on public.coupons
  for each row execute function private.set_updated_at();

alter table public.bookings
  add column if not exists original_price_clp integer,
  add column if not exists discount_clp integer not null default 0,
  add column if not exists coupon_code text,
  add column if not exists platform_fee_clp integer not null default 0,
  add column if not exists admin_notes text;

update public.bookings
set original_price_clp = price_clp
where original_price_clp is null;

update public.bookings b
set platform_fee_clp = round(b.price_clp * w.commission_rate_pct / 100.0)::integer
from public.workshops w
where w.id = b.workshop_id
  and b.platform_fee_clp = 0
  and b.price_clp > 0;

alter table public.workshop_reviews
  add column if not exists is_hidden boolean not null default false,
  add column if not exists hidden_reason text,
  add column if not exists hidden_at timestamptz;

create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles(id) on delete set null,
  admin_email text,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_at_idx
  on public.admin_audit_logs (created_at desc);

create index if not exists admin_audit_logs_entity_idx
  on public.admin_audit_logs (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- 2. Private admin & audit helpers
-- ---------------------------------------------------------------------------

create or replace function private.is_active_admin(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_uid is not null and exists (
    select 1
    from public.profiles p
    where p.id = p_uid
      and p.role = 'admin'
      and p.is_suspended = false
  );
$$;

grant usage on schema private to authenticated;
revoke all on function private.is_active_admin(uuid) from public, anon;
grant execute on function private.is_active_admin(uuid) to authenticated;

create or replace function private.log_admin_action(
  p_admin_id uuid,
  p_action text,
  p_entity_type text,
  p_entity_id text,
  p_summary text,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  select u.email into v_email
  from auth.users u
  where u.id = p_admin_id;

  insert into public.admin_audit_logs (
    admin_id,
    admin_email,
    action,
    entity_type,
    entity_id,
    summary,
    metadata
  ) values (
    p_admin_id,
    v_email,
    p_action,
    p_entity_type,
    p_entity_id,
    p_summary,
    coalesce(p_metadata, '{}'::jsonb)
  );
end;
$$;

revoke all on function private.log_admin_action(uuid, text, text, text, text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Trigger hardening (protect role, suspension, commission, featured)
-- ---------------------------------------------------------------------------

create or replace function private.prevent_role_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and (
    new.role is distinct from old.role
    or new.is_suspended is distinct from old.is_suspended
    or new.suspended_reason is distinct from old.suspended_reason
    or new.suspended_at is distinct from old.suspended_at
  ) then
    raise exception 'No tienes permisos para modificar el rol o estado de suspensión de la cuenta.' using errcode = '42501';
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
    if not private.is_active_admin((select auth.uid())) then
      if new.status is distinct from old.status
         or new.rating_avg is distinct from old.rating_avg
         or new.review_count is distinct from old.review_count
         or new.rejection_reason is distinct from old.rejection_reason
         or new.commission_rate_pct is distinct from old.commission_rate_pct
         or new.is_featured is distinct from old.is_featured then
        raise exception 'No tienes permisos para modificar el estado, comisión o reputación del taller.' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Grants & RLS Policies
-- ---------------------------------------------------------------------------

grant select on public.coupons to authenticated;
grant select on public.admin_audit_logs to authenticated;

alter table public.coupons enable row level security;
alter table public.admin_audit_logs enable row level security;

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles
  for select
  to authenticated
  using (private.is_active_admin((select auth.uid())));

drop policy if exists "Admins can view all bikes" on public.bikes;
create policy "Admins can view all bikes"
  on public.bikes
  for select
  to authenticated
  using (private.is_active_admin((select auth.uid())));

drop policy if exists "Admins can view all coupons" on public.coupons;
create policy "Admins can view all coupons"
  on public.coupons
  for select
  to authenticated
  using (private.is_active_admin((select auth.uid())));

drop policy if exists "Admins can view audit logs" on public.admin_audit_logs;
create policy "Admins can view audit logs"
  on public.admin_audit_logs
  for select
  to authenticated
  using (private.is_active_admin((select auth.uid())));

drop policy if exists "Reviews of approved workshops are publicly viewable" on public.workshop_reviews;
create policy "Reviews of approved workshops are publicly viewable"
  on public.workshop_reviews
  for select
  to anon, authenticated
  using (
    is_hidden = false
    and exists (
      select 1 from public.workshops w
      where w.id = workshop_id
        and (
          w.status = 'approved'
          or w.owner_id = (select auth.uid())
        )
    )
  );

drop policy if exists "Admins can view all workshop reviews" on public.workshop_reviews;
create policy "Admins can view all workshop reviews"
  on public.workshop_reviews
  for select
  to authenticated
  using (private.is_active_admin((select auth.uid())));

-- ---------------------------------------------------------------------------
-- 5. Coupons & Checkout RPCs
-- ---------------------------------------------------------------------------

create or replace function public.validate_coupon(
  p_code text,
  p_workshop_id bigint,
  p_price_clp integer
)
returns table (
  valid boolean,
  message text,
  code text,
  discount_type text,
  discount_value integer,
  discount_clp integer,
  final_price_clp integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_clean_code text := upper(trim(coalesce(p_code, '')));
  v_coupon public.coupons%rowtype;
  v_discount_clp integer := 0;
  v_final_price integer := greatest(0, coalesce(p_price_clp, 0));
begin
  if v_clean_code = '' then
    return query select false, 'Ingresa un código de cupón.', ''::text, null::text, 0, 0, v_final_price;
    return;
  end if;

  select * into v_coupon
  from public.coupons c
  where upper(c.code) = v_clean_code;

  if not found or v_coupon.active = false then
    return query select false, 'Este cupón no existe o no está activo.', v_clean_code, null::text, 0, 0, v_final_price;
    return;
  end if;

  if v_coupon.expires_at is not null and v_coupon.expires_at <= now() then
    return query select false, 'Este cupón ya venció.', v_coupon.code, v_coupon.discount_type, v_coupon.discount_value, 0, v_final_price;
    return;
  end if;

  if v_coupon.max_uses is not null and v_coupon.uses_count >= v_coupon.max_uses then
    return query select false, 'Este cupón alcanzó el máximo de usos disponibles.', v_coupon.code, v_coupon.discount_type, v_coupon.discount_value, 0, v_final_price;
    return;
  end if;

  if v_coupon.workshop_id is not null and v_coupon.workshop_id <> p_workshop_id then
    return query select false, 'Este cupón no aplica para el taller seleccionado.', v_coupon.code, v_coupon.discount_type, v_coupon.discount_value, 0, v_final_price;
    return;
  end if;

  if v_final_price < v_coupon.min_booking_clp then
    return query select false, 'El monto mínimo para este cupón es $' || to_char(v_coupon.min_booking_clp, 'FM999G999G999') || '.', v_coupon.code, v_coupon.discount_type, v_coupon.discount_value, 0, v_final_price;
    return;
  end if;

  if v_coupon.discount_type = 'percentage' then
    v_discount_clp := least(v_final_price, round(v_final_price * v_coupon.discount_value / 100.0)::integer);
  else
    v_discount_clp := least(v_final_price, v_coupon.discount_value);
  end if;

  v_final_price := greatest(0, v_final_price - v_discount_clp);

  return query select
    true,
    'Cupón aplicado correctamente.',
    v_coupon.code,
    v_coupon.discount_type,
    v_coupon.discount_value,
    v_discount_clp,
    v_final_price;
end;
$$;

grant execute on function public.validate_coupon(text, bigint, integer) to anon, authenticated;

-- Drop 16-arg overload before creating 17-arg create_booking with optional p_coupon_code
drop function if exists public.create_booking(
  bigint, text, date, time, text, text, text, text, text, text, text, text, text, text, bigint, text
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
  p_coupon_code text default null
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
    'simulated_paid',
    'confirmed',
    v_qr
  )
  returning id into v_booking_id;

  return query select v_booking_id, v_code, v_token, v_qr;
end;
$$;

grant execute on function public.create_booking(
  bigint, text, date, time, text, text, text, text, text, text, text, text, text, text, bigint, text, text
) to anon, authenticated;

-- Update submit_workshop_review to only average visible (non-hidden) reviews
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
#variable_conflict use_column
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
  where r.workshop_id = v_booking.workshop_id
    and r.is_hidden = false;

  update public.workshops w
  set rating_avg = coalesce(v_avg, 0),
      review_count = coalesce(v_count, 0)
  where w.id = v_booking.workshop_id;

  return query select v_review_id, v_overall;
end;
$$;

-- Update admin_review_workshop to check active admin & record audit log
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
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_ws_name text;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Solo el equipo administrador de icibici puede revisar talleres.' using errcode = '42501';
  end if;

  if p_decision not in ('approved', 'rejected', 'suspended') then
    raise exception 'Decisión inválida.';
  end if;

  update public.workshops w
  set status = p_decision,
      rejection_reason = case
        when p_decision = 'approved' then null
        else v_clean_reason
      end
  where w.id = p_workshop_id
  returning w.name into v_ws_name;

  if not found then
    raise exception 'No encontramos ese taller.';
  end if;

  perform private.log_admin_action(
    v_uid,
    'workshop_' || p_decision,
    'workshop',
    p_workshop_id::text,
    'Taller "' || v_ws_name || '" cambiado a ' || p_decision || coalesce(' (' || v_clean_reason || ')', ''),
    jsonb_build_object('decision', p_decision, 'reason', v_clean_reason)
  );

  return query select p_workshop_id, p_decision;
end;
$$;

revoke all on function public.admin_review_workshop(bigint, text, text) from public, anon;
grant execute on function public.admin_review_workshop(bigint, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. New Superadmin RPCs
-- ---------------------------------------------------------------------------

-- List all users with auth email, bikes count, bookings count, total spent, and workshop info
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  full_name text,
  phone text,
  role text,
  preferred_commune_slug text,
  is_suspended boolean,
  suspended_reason text,
  suspended_at timestamptz,
  created_at timestamptz,
  bikes_count integer,
  bookings_count integer,
  total_spent_clp bigint,
  workshop_name text,
  workshop_status text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    u.email::text,
    p.full_name,
    p.phone,
    p.role,
    p.preferred_commune_slug,
    p.is_suspended,
    p.suspended_reason,
    p.suspended_at,
    p.created_at,
    coalesce(bk.cnt, 0)::integer as bikes_count,
    coalesce(bg.cnt, 0)::integer as bookings_count,
    coalesce(bg.spent, 0)::bigint as total_spent_clp,
    ws.name as workshop_name,
    ws.status as workshop_status
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join (
    select b.user_id, count(*)::integer as cnt
    from public.bikes b
    where b.archived_at is null
    group by b.user_id
  ) bk on bk.user_id = p.id
  left join (
    select r.user_id,
           count(*)::integer as cnt,
           sum(case when r.payment_status <> 'refunded' then r.price_clp else 0 end)::bigint as spent
    from public.bookings r
    where r.user_id is not null
    group by r.user_id
  ) bg on bg.user_id = p.id
  left join lateral (
    select w.name, w.status
    from public.workshops w
    where w.owner_id = p.id
    limit 1
  ) ws on true
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Update workshop commission % and featured toggle
create or replace function public.admin_update_workshop_settings(
  p_workshop_id bigint,
  p_commission_rate_pct numeric,
  p_is_featured boolean
)
returns table (
  workshop_id bigint,
  commission_rate_pct numeric(5,2),
  is_featured boolean
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_ws_name text;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  if p_commission_rate_pct is null or p_commission_rate_pct < 0 or p_commission_rate_pct > 50 then
    raise exception 'La comisión debe estar entre 0%% y 50%%.';
  end if;

  update public.workshops w
  set commission_rate_pct = round(p_commission_rate_pct, 2),
      is_featured = coalesce(p_is_featured, false)
  where w.id = p_workshop_id
  returning w.name into v_ws_name;

  if not found then
    raise exception 'No encontramos ese taller.';
  end if;

  perform private.log_admin_action(
    v_uid,
    'workshop_settings_updated',
    'workshop',
    p_workshop_id::text,
    'Actualizó configuración de "' || v_ws_name || '": comisión ' || round(p_commission_rate_pct, 2) || '%, destacado=' || coalesce(p_is_featured, false),
    jsonb_build_object('commission_rate_pct', round(p_commission_rate_pct, 2), 'is_featured', coalesce(p_is_featured, false))
  );

  return query select p_workshop_id, round(p_commission_rate_pct, 2)::numeric(5,2), coalesce(p_is_featured, false);
end;
$$;

revoke all on function public.admin_update_workshop_settings(bigint, numeric, boolean) from public, anon;
grant execute on function public.admin_update_workshop_settings(bigint, numeric, boolean) to authenticated;

-- Suspend or reactivate user account (reversible logical deactivation)
create or replace function public.admin_set_user_suspension(
  p_target_user_id uuid,
  p_suspend boolean,
  p_reason text default null
)
returns table (
  user_id uuid,
  is_suspended boolean
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_target_email text;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  if p_target_user_id = v_uid then
    raise exception 'No puedes suspender tu propia cuenta de administrador.';
  end if;

  update public.profiles p
  set is_suspended = coalesce(p_suspend, false),
      suspended_reason = case when coalesce(p_suspend, false) then v_clean_reason else null end,
      suspended_at = case when coalesce(p_suspend, false) then now() else null end
  where p.id = p_target_user_id;

  if not found then
    raise exception 'No encontramos ese usuario.';
  end if;

  select u.email into v_target_email from auth.users u where u.id = p_target_user_id;

  perform private.log_admin_action(
    v_uid,
    case when coalesce(p_suspend, false) then 'user_suspended' else 'user_reactivated' end,
    'profile',
    p_target_user_id::text,
    case
      when coalesce(p_suspend, false)
        then 'Suspendió la cuenta ' || coalesce(v_target_email, p_target_user_id::text) || coalesce(' (' || v_clean_reason || ')', '')
      else 'Reactivó la cuenta ' || coalesce(v_target_email, p_target_user_id::text)
    end,
    jsonb_build_object('is_suspended', coalesce(p_suspend, false), 'reason', v_clean_reason)
  );

  return query select p_target_user_id, coalesce(p_suspend, false);
end;
$$;

revoke all on function public.admin_set_user_suspension(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_user_suspension(uuid, boolean, text) to authenticated;

-- Update user role (promote/change admin team)
create or replace function public.admin_update_user_role(
  p_target_user_id uuid,
  p_new_role text
)
returns table (
  user_id uuid,
  role text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_target_email text;
  v_old_role text;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  if p_new_role not in ('cyclist', 'workshop', 'admin') then
    raise exception 'Rol inválido.';
  end if;

  if p_target_user_id = v_uid and p_new_role <> 'admin' then
    raise exception 'No puedes quitarte el rol de administrador a ti mismo.';
  end if;

  select p.role into v_old_role
  from public.profiles p
  where p.id = p_target_user_id
  for update;

  if not found then
    raise exception 'No encontramos ese usuario.';
  end if;

  update public.profiles p
  set role = p_new_role
  where p.id = p_target_user_id;

  select u.email into v_target_email from auth.users u where u.id = p_target_user_id;

  perform private.log_admin_action(
    v_uid,
    'user_role_changed',
    'profile',
    p_target_user_id::text,
    'Cambió rol de ' || coalesce(v_target_email, p_target_user_id::text) || ' de "' || v_old_role || '" a "' || p_new_role || '"',
    jsonb_build_object('old_role', v_old_role, 'new_role', p_new_role)
  );

  return query select p_target_user_id, p_new_role;
end;
$$;

revoke all on function public.admin_update_user_role(uuid, text) from public, anon;
grant execute on function public.admin_update_user_role(uuid, text) to authenticated;

-- Intervene global booking (cancel with 100% refund or force dispute resolution)
create or replace function public.admin_intervene_booking(
  p_booking_id bigint,
  p_action text,
  p_reason text default null
)
returns table (
  booking_id bigint,
  status text,
  payment_status text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_booking public.bookings%rowtype;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_new_status text;
  v_new_payment text;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  if p_action not in ('force_cancel_refund', 'force_complete', 'force_no_show') then
    raise exception 'Acción administrativa inválida.';
  end if;

  select * into v_booking
  from public.bookings b
  where b.id = p_booking_id
  for update;

  if not found then
    raise exception 'No encontramos esa reserva.';
  end if;

  if p_action = 'force_cancel_refund' then
    v_new_status := 'cancelled_by_workshop';
    v_new_payment := 'refunded';
    update public.bookings b
    set status = v_new_status,
        cancelled_at = coalesce(b.cancelled_at, now()),
        cancellation_refund_pct = 100,
        payment_status = v_new_payment,
        admin_notes = coalesce(v_clean_reason, b.admin_notes)
    where b.id = v_booking.id;
  elsif p_action = 'force_complete' then
    v_new_status := 'completed';
    v_new_payment := v_booking.payment_status;
    update public.bookings b
    set status = v_new_status,
        completed_at = coalesce(b.completed_at, now()),
        admin_notes = coalesce(v_clean_reason, b.admin_notes)
    where b.id = v_booking.id;
  else
    v_new_status := 'no_show';
    v_new_payment := v_booking.payment_status;
    update public.bookings b
    set status = v_new_status,
        admin_notes = coalesce(v_clean_reason, b.admin_notes)
    where b.id = v_booking.id;
  end if;

  perform private.log_admin_action(
    v_uid,
    'booking_' || p_action,
    'booking',
    v_booking.booking_code,
    'Intervino reserva ' || v_booking.booking_code || ' (' || p_action || ')' || coalesce(': ' || v_clean_reason, ''),
    jsonb_build_object('booking_id', v_booking.id, 'action', p_action, 'reason', v_clean_reason)
  );

  return query select v_booking.id, v_new_status, v_new_payment;
end;
$$;

revoke all on function public.admin_intervene_booking(bigint, text, text) from public, anon;
grant execute on function public.admin_intervene_booking(bigint, text, text) to authenticated;

-- Create discount coupon
create or replace function public.admin_create_coupon(
  p_code text,
  p_description text,
  p_discount_type text,
  p_discount_value integer,
  p_min_booking_clp integer default 0,
  p_max_uses integer default null,
  p_workshop_id bigint default null,
  p_expires_at timestamptz default null
)
returns table (
  coupon_id bigint,
  code text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_clean_code text := upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g'));
  v_coupon_id bigint;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  if char_length(v_clean_code) < 3 or char_length(v_clean_code) > 32 then
    raise exception 'El código del cupón debe tener entre 3 y 32 caracteres.';
  end if;

  if p_discount_type not in ('percentage', 'fixed_clp') then
    raise exception 'Tipo de descuento inválido.';
  end if;

  if p_discount_value is null or p_discount_value <= 0 then
    raise exception 'El valor del descuento debe ser mayor a 0.';
  end if;

  if p_discount_type = 'percentage' and p_discount_value > 100 then
    raise exception 'Un descuento porcentual no puede superar el 100%%.';
  end if;

  if exists (select 1 from public.coupons c where upper(c.code) = v_clean_code) then
    raise exception 'Ya existe un cupón con el código %.', v_clean_code;
  end if;

  insert into public.coupons (
    code,
    description,
    discount_type,
    discount_value,
    min_booking_clp,
    max_uses,
    workshop_id,
    active,
    expires_at,
    created_by
  ) values (
    v_clean_code,
    nullif(trim(coalesce(p_description, '')), ''),
    p_discount_type,
    p_discount_value,
    greatest(0, coalesce(p_min_booking_clp, 0)),
    case when p_max_uses is not null and p_max_uses > 0 then p_max_uses else null end,
    p_workshop_id,
    true,
    p_expires_at,
    v_uid
  )
  returning id into v_coupon_id;

  perform private.log_admin_action(
    v_uid,
    'coupon_created',
    'coupon',
    v_clean_code,
    'Creó cupón ' || v_clean_code || ' (' ||
      case when p_discount_type = 'percentage' then p_discount_value::text || '%' else '$' || p_discount_value::text end || ')',
    jsonb_build_object(
      'coupon_id', v_coupon_id,
      'discount_type', p_discount_type,
      'discount_value', p_discount_value,
      'workshop_id', p_workshop_id
    )
  );

  return query select v_coupon_id, v_clean_code;
end;
$$;

revoke all on function public.admin_create_coupon(text, text, text, integer, integer, integer, bigint, timestamptz) from public, anon;
grant execute on function public.admin_create_coupon(text, text, text, integer, integer, integer, bigint, timestamptz) to authenticated;

-- Toggle coupon active state
create or replace function public.admin_toggle_coupon(
  p_coupon_id bigint,
  p_active boolean
)
returns table (
  coupon_id bigint,
  active boolean
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_code text;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  update public.coupons c
  set active = coalesce(p_active, false)
  where c.id = p_coupon_id
  returning c.code into v_code;

  if not found then
    raise exception 'No encontramos ese cupón.';
  end if;

  perform private.log_admin_action(
    v_uid,
    case when coalesce(p_active, false) then 'coupon_activated' else 'coupon_deactivated' end,
    'coupon',
    v_code,
    case when coalesce(p_active, false) then 'Activó el cupón ' else 'Desactivó el cupón ' end || v_code,
    jsonb_build_object('coupon_id', p_coupon_id, 'active', coalesce(p_active, false))
  );

  return query select p_coupon_id, coalesce(p_active, false);
end;
$$;

revoke all on function public.admin_toggle_coupon(bigint, boolean) from public, anon;
grant execute on function public.admin_toggle_coupon(bigint, boolean) to authenticated;

-- Moderate review (hide/restore and recalculate workshop rating)
create or replace function public.admin_moderate_review(
  p_review_id bigint,
  p_hide boolean,
  p_reason text default null
)
returns table (
  review_id bigint,
  is_hidden boolean,
  workshop_rating_avg numeric(3,2),
  workshop_review_count integer
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_workshop_id bigint;
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_avg numeric(3,2);
  v_count integer;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  update public.workshop_reviews r
  set is_hidden = coalesce(p_hide, false),
      hidden_reason = case when coalesce(p_hide, false) then v_clean_reason else null end,
      hidden_at = case when coalesce(p_hide, false) then now() else null end
  where r.id = p_review_id
  returning r.workshop_id into v_workshop_id;

  if not found then
    raise exception 'No encontramos esa reseña.';
  end if;

  select round(avg(r.overall_rating), 2), count(*)::integer
    into v_avg, v_count
  from public.workshop_reviews r
  where r.workshop_id = v_workshop_id
    and r.is_hidden = false;

  update public.workshops w
  set rating_avg = coalesce(v_avg, 0),
      review_count = coalesce(v_count, 0)
  where w.id = v_workshop_id;

  perform private.log_admin_action(
    v_uid,
    case when coalesce(p_hide, false) then 'review_hidden' else 'review_restored' end,
    'review',
    p_review_id::text,
    case when coalesce(p_hide, false) then 'Ocultó reseña #' else 'Restauró reseña #' end || p_review_id::text || coalesce(' (' || v_clean_reason || ')', ''),
    jsonb_build_object('workshop_id', v_workshop_id, 'is_hidden', coalesce(p_hide, false), 'reason', v_clean_reason)
  );

  return query select p_review_id, coalesce(p_hide, false), coalesce(v_avg, 0)::numeric(3,2), coalesce(v_count, 0);
end;
$$;

revoke all on function public.admin_moderate_review(bigint, boolean, text) from public, anon;
grant execute on function public.admin_moderate_review(bigint, boolean, text) to authenticated;
