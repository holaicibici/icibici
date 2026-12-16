-- Add auth and first-booking enforcement columns to coupons and seed BIENVENIDA10

alter table public.coupons
  add column if not exists requires_auth boolean not null default false,
  add column if not exists first_booking_only boolean not null default false;

insert into public.coupons (
  code,
  description,
  discount_type,
  discount_value,
  min_booking_clp,
  max_uses,
  workshop_id,
  active,
  requires_auth,
  first_booking_only
) values (
  'BIENVENIDA10',
  '10% de descuento en tu primera reserva al crear cuenta en icibici',
  'percentage',
  10,
  0,
  null,
  null,
  true,
  true,
  true
)
on conflict (code) do update
  set requires_auth = true,
      first_booking_only = true,
      active = true;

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
  v_user_id uuid := auth.uid();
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

  if (v_coupon.requires_auth or v_coupon.first_booking_only) and v_user_id is null then
    return query select false, 'Crea tu cuenta o inicia sesión para usar este cupón de bienvenida.', v_coupon.code, v_coupon.discount_type, v_coupon.discount_value, 0, v_final_price;
    return;
  end if;

  if v_coupon.first_booking_only and exists (
    select 1
    from public.bookings b
    where b.user_id = v_user_id
      and b.status not in ('cancelled_by_customer', 'cancelled_by_workshop', 'expired')
  ) then
    return query select false, 'Este cupón es válido solo para tu primera reserva en icibici.', v_coupon.code, v_coupon.discount_type, v_coupon.discount_value, 0, v_final_price;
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

    if (v_coupon.requires_auth or v_coupon.first_booking_only) and v_user_id is null then
      raise exception 'Crea tu cuenta o inicia sesión para usar este cupón de bienvenida.';
    end if;

    if v_coupon.first_booking_only and exists (
      select 1
      from public.bookings b
      where b.user_id = v_user_id
        and b.status not in ('cancelled_by_customer', 'cancelled_by_workshop', 'expired')
    ) then
      raise exception 'Este cupón es válido solo para tu primera reserva en icibici.';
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
