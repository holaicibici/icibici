-- ============================================================================
-- Superadmin Operational Hardening:
-- 1. admin_update_workshop_profile: Superadmin edits basic workshop profile
-- 2. workshop_resubmit_application: Rejected workshop edits & resubmits
-- 3. admin_set_user_suspension: Cascades suspension to owned workshops
-- 4. admin_dashboard_metrics: Exact SQL KPIs (no 200-row cap) by period
-- 5. admin_get_booking_diagnostics: Payment webhook & notification logs
-- 6. admin_create_coupon: Expose requires_auth & first_booking_only flags
-- ============================================================================

-- 1. Admin edits basic workshop profile
create or replace function public.admin_update_workshop_profile(
  p_workshop_id bigint,
  p_name text,
  p_commune_slug text,
  p_address text,
  p_phone text,
  p_description text,
  p_max_daily_bikes integer,
  p_min_advance_hours integer
)
returns table (
  workshop_id bigint,
  name text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_clean_name text := trim(coalesce(p_name, ''));
  v_clean_address text := trim(coalesce(p_address, ''));
  v_clean_phone text := nullif(trim(coalesce(p_phone, '')), '');
  v_clean_desc text := nullif(trim(coalesce(p_description, '')), '');
  v_clean_commune text := trim(coalesce(p_commune_slug, ''));
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  if v_clean_name = '' or v_clean_address = '' then
    raise exception 'El nombre y la dirección del taller son obligatorios.';
  end if;

  if not exists (
    select 1 from public.communes c where c.slug = v_clean_commune
  ) then
    raise exception 'La comuna seleccionada no es válida.';
  end if;

  if p_max_daily_bikes is null or p_max_daily_bikes < 1 or p_max_daily_bikes > 50 then
    raise exception 'La capacidad diaria debe estar entre 1 y 50 bicicletas.';
  end if;

  if p_min_advance_hours is null or p_min_advance_hours < 0 or p_min_advance_hours > 168 then
    raise exception 'La anticipación mínima debe estar entre 0 y 168 horas.';
  end if;

  update public.workshops w
  set name = v_clean_name,
      commune_slug = v_clean_commune,
      address = v_clean_address,
      phone = v_clean_phone,
      description = v_clean_desc,
      max_daily_bikes = p_max_daily_bikes,
      min_advance_hours = p_min_advance_hours,
      updated_at = now()
  where w.id = p_workshop_id;

  if not found then
    raise exception 'No encontramos ese taller.';
  end if;

  perform private.log_admin_action(
    v_uid,
    'workshop_profile_updated',
    'workshop',
    p_workshop_id::text,
    'Editó ficha básica del taller "' || v_clean_name || '" (' || v_clean_commune || ')',
    jsonb_build_object(
      'name', v_clean_name,
      'commune_slug', v_clean_commune,
      'address', v_clean_address,
      'phone', v_clean_phone,
      'max_daily_bikes', p_max_daily_bikes,
      'min_advance_hours', p_min_advance_hours
    )
  );

  return query select p_workshop_id, v_clean_name;
end;
$$;

revoke all on function public.admin_update_workshop_profile(bigint, text, text, text, text, text, integer, integer) from public, anon;
grant execute on function public.admin_update_workshop_profile(bigint, text, text, text, text, text, integer, integer) to authenticated;

-- 2. Workshop owner edits & resubmits a rejected application
create or replace function public.workshop_resubmit_application(
  p_workshop_id bigint,
  p_name text,
  p_commune_slug text,
  p_address text,
  p_phone text,
  p_description text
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
  v_clean_name text := trim(coalesce(p_name, ''));
  v_clean_address text := trim(coalesce(p_address, ''));
  v_clean_phone text := trim(coalesce(p_phone, ''));
  v_clean_desc text := nullif(trim(coalesce(p_description, '')), '');
  v_clean_commune text := trim(coalesce(p_commune_slug, ''));
  v_ws public.workshops%rowtype;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para reenviar tu postulación.' using errcode = '42501';
  end if;

  if exists (
    select 1 from public.profiles p
    where p.id = v_uid and p.is_suspended = true
  ) then
    raise exception 'Tu cuenta está suspendida.' using errcode = '42501';
  end if;

  if v_clean_name = '' or v_clean_address = '' or v_clean_phone = '' then
    raise exception 'Completa el nombre, dirección y teléfono de tu taller.';
  end if;

  if not exists (
    select 1 from public.communes c where c.slug = v_clean_commune
  ) then
    raise exception 'La comuna seleccionada no es válida.';
  end if;

  select * into v_ws
  from public.workshops w
  where w.id = p_workshop_id
    and w.owner_id = v_uid
  for update;

  if not found then
    raise exception 'No encontramos un taller asociado a tu cuenta.' using errcode = '42501';
  end if;

  if v_ws.status <> 'rejected' then
    raise exception 'Solo puedes reenviar a revisión un taller en estado rechazado.';
  end if;

  update public.workshops w
  set name = v_clean_name,
      commune_slug = v_clean_commune,
      address = v_clean_address,
      phone = v_clean_phone,
      description = v_clean_desc,
      status = 'pending',
      rejection_reason = null,
      updated_at = now()
  where w.id = p_workshop_id;

  return query select p_workshop_id, 'pending'::text;
end;
$$;

revoke all on function public.workshop_resubmit_application(bigint, text, text, text, text, text) from public, anon;
grant execute on function public.workshop_resubmit_application(bigint, text, text, text, text, text) to authenticated;

-- 3. Update admin_set_user_suspension to cascade to owned workshops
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
  v_ws_names text[];
  v_ws_count integer := 0;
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

  if coalesce(p_suspend, false) then
    with updated_ws as (
      update public.workshops w
      set status = 'suspended',
          rejection_reason = coalesce(
            v_clean_reason,
            'Cuenta del responsable suspendida por administración'
          ),
          updated_at = now()
      where w.owner_id = p_target_user_id
        and w.status in ('approved', 'pending')
      returning w.name
    )
    select coalesce(array_agg(name), '{}'::text[]), count(*)::integer
    into v_ws_names, v_ws_count
    from updated_ws;
  end if;

  select u.email into v_target_email from auth.users u where u.id = p_target_user_id;

  perform private.log_admin_action(
    v_uid,
    case when coalesce(p_suspend, false) then 'user_suspended' else 'user_reactivated' end,
    'profile',
    p_target_user_id::text,
    case
      when coalesce(p_suspend, false)
        then 'Suspendió la cuenta ' || coalesce(v_target_email, p_target_user_id::text) ||
          case when v_ws_count > 0 then ' y ocultó ' || v_ws_count::text || ' taller(es): ' || array_to_string(v_ws_names, ', ') else '' end ||
          coalesce(' (' || v_clean_reason || ')', '')
      else 'Reactivó la cuenta ' || coalesce(v_target_email, p_target_user_id::text)
    end,
    jsonb_build_object(
      'is_suspended', coalesce(p_suspend, false),
      'reason', v_clean_reason,
      'suspended_workshops_count', v_ws_count,
      'suspended_workshops', coalesce(to_jsonb(v_ws_names), '[]'::jsonb)
    )
  );

  return query select p_target_user_id, coalesce(p_suspend, false);
end;
$$;

revoke all on function public.admin_set_user_suspension(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_user_suspension(uuid, boolean, text) to authenticated;

-- 4. Exact SQL financial KPIs without row caps
create or replace function public.admin_dashboard_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_month_start timestamptz := date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago';
  v_last_30d_start timestamptz := now() - interval '30 days';
  v_month jsonb;
  v_last_30d jsonb;
  v_all_time jsonb;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  with scoped as (
    select
      b.workshop_id,
      w.name as workshop_name,
      w.commune_slug,
      w.commission_rate_pct,
      b.status,
      b.payment_status,
      b.price_clp,
      coalesce(b.discount_clp, 0) as discount_clp,
      coalesce(b.platform_fee_clp, 0) as platform_fee_clp,
      (b.payment_status <> 'refunded' and b.status not in ('expired', 'pending_payment')) as is_paid
    from public.bookings b
    join public.workshops w on w.id = b.workshop_id
    where b.created_at >= v_month_start
  ),
  by_ws as (
    select
      workshop_id,
      workshop_name,
      commune_slug,
      commission_rate_pct,
      count(*)::integer as total_bookings,
      count(*) filter (where is_paid)::integer as paid_bookings,
      count(*) filter (where status = 'completed')::integer as completed_bookings,
      coalesce(sum(price_clp) filter (where is_paid), 0)::bigint as gmv_clp,
      coalesce(sum(discount_clp) filter (where is_paid), 0)::bigint as discounts_clp,
      coalesce(sum(platform_fee_clp) filter (where is_paid), 0)::bigint as commissions_clp
    from scoped
    group by workshop_id, workshop_name, commune_slug, commission_rate_pct
    order by gmv_clp desc, total_bookings desc
  )
  select jsonb_build_object(
    'total_bookings', coalesce((select count(*)::integer from scoped), 0),
    'paid_bookings', coalesce((select count(*) filter (where is_paid)::integer from scoped), 0),
    'active_bookings', coalesce((select count(*) filter (where status in ('confirmed', 'received', 'ready_for_pickup'))::integer from scoped), 0),
    'completed_bookings', coalesce((select count(*) filter (where status = 'completed')::integer from scoped), 0),
    'cancelled_bookings', coalesce((select count(*) filter (where status in ('cancelled_by_customer', 'cancelled_by_workshop', 'no_show'))::integer from scoped), 0),
    'gmv_clp', coalesce((select sum(price_clp) filter (where is_paid)::bigint from scoped), 0),
    'discounts_clp', coalesce((select sum(discount_clp) filter (where is_paid)::bigint from scoped), 0),
    'commissions_clp', coalesce((select sum(platform_fee_clp) filter (where is_paid)::bigint from scoped), 0),
    'by_workshop', coalesce((select jsonb_agg(to_jsonb(by_ws)) from by_ws), '[]'::jsonb)
  ) into v_month;

  with scoped as (
    select
      b.workshop_id,
      w.name as workshop_name,
      w.commune_slug,
      w.commission_rate_pct,
      b.status,
      b.payment_status,
      b.price_clp,
      coalesce(b.discount_clp, 0) as discount_clp,
      coalesce(b.platform_fee_clp, 0) as platform_fee_clp,
      (b.payment_status <> 'refunded' and b.status not in ('expired', 'pending_payment')) as is_paid
    from public.bookings b
    join public.workshops w on w.id = b.workshop_id
    where b.created_at >= v_last_30d_start
  ),
  by_ws as (
    select
      workshop_id,
      workshop_name,
      commune_slug,
      commission_rate_pct,
      count(*)::integer as total_bookings,
      count(*) filter (where is_paid)::integer as paid_bookings,
      count(*) filter (where status = 'completed')::integer as completed_bookings,
      coalesce(sum(price_clp) filter (where is_paid), 0)::bigint as gmv_clp,
      coalesce(sum(discount_clp) filter (where is_paid), 0)::bigint as discounts_clp,
      coalesce(sum(platform_fee_clp) filter (where is_paid), 0)::bigint as commissions_clp
    from scoped
    group by workshop_id, workshop_name, commune_slug, commission_rate_pct
    order by gmv_clp desc, total_bookings desc
  )
  select jsonb_build_object(
    'total_bookings', coalesce((select count(*)::integer from scoped), 0),
    'paid_bookings', coalesce((select count(*) filter (where is_paid)::integer from scoped), 0),
    'active_bookings', coalesce((select count(*) filter (where status in ('confirmed', 'received', 'ready_for_pickup'))::integer from scoped), 0),
    'completed_bookings', coalesce((select count(*) filter (where status = 'completed')::integer from scoped), 0),
    'cancelled_bookings', coalesce((select count(*) filter (where status in ('cancelled_by_customer', 'cancelled_by_workshop', 'no_show'))::integer from scoped), 0),
    'gmv_clp', coalesce((select sum(price_clp) filter (where is_paid)::bigint from scoped), 0),
    'discounts_clp', coalesce((select sum(discount_clp) filter (where is_paid)::bigint from scoped), 0),
    'commissions_clp', coalesce((select sum(platform_fee_clp) filter (where is_paid)::bigint from scoped), 0),
    'by_workshop', coalesce((select jsonb_agg(to_jsonb(by_ws)) from by_ws), '[]'::jsonb)
  ) into v_last_30d;

  with scoped as (
    select
      b.workshop_id,
      w.name as workshop_name,
      w.commune_slug,
      w.commission_rate_pct,
      b.status,
      b.payment_status,
      b.price_clp,
      coalesce(b.discount_clp, 0) as discount_clp,
      coalesce(b.platform_fee_clp, 0) as platform_fee_clp,
      (b.payment_status <> 'refunded' and b.status not in ('expired', 'pending_payment')) as is_paid
    from public.bookings b
    join public.workshops w on w.id = b.workshop_id
  ),
  by_ws as (
    select
      workshop_id,
      workshop_name,
      commune_slug,
      commission_rate_pct,
      count(*)::integer as total_bookings,
      count(*) filter (where is_paid)::integer as paid_bookings,
      count(*) filter (where status = 'completed')::integer as completed_bookings,
      coalesce(sum(price_clp) filter (where is_paid), 0)::bigint as gmv_clp,
      coalesce(sum(discount_clp) filter (where is_paid), 0)::bigint as discounts_clp,
      coalesce(sum(platform_fee_clp) filter (where is_paid), 0)::bigint as commissions_clp
    from scoped
    group by workshop_id, workshop_name, commune_slug, commission_rate_pct
    order by gmv_clp desc, total_bookings desc
  )
  select jsonb_build_object(
    'total_bookings', coalesce((select count(*)::integer from scoped), 0),
    'paid_bookings', coalesce((select count(*) filter (where is_paid)::integer from scoped), 0),
    'active_bookings', coalesce((select count(*) filter (where status in ('confirmed', 'received', 'ready_for_pickup'))::integer from scoped), 0),
    'completed_bookings', coalesce((select count(*) filter (where status = 'completed')::integer from scoped), 0),
    'cancelled_bookings', coalesce((select count(*) filter (where status in ('cancelled_by_customer', 'cancelled_by_workshop', 'no_show'))::integer from scoped), 0),
    'gmv_clp', coalesce((select sum(price_clp) filter (where is_paid)::bigint from scoped), 0),
    'discounts_clp', coalesce((select sum(discount_clp) filter (where is_paid)::bigint from scoped), 0),
    'commissions_clp', coalesce((select sum(platform_fee_clp) filter (where is_paid)::bigint from scoped), 0),
    'by_workshop', coalesce((select jsonb_agg(to_jsonb(by_ws)) from by_ws), '[]'::jsonb)
  ) into v_all_time;

  return jsonb_build_object(
    'month', v_month,
    'last_30d', v_last_30d,
    'all_time', v_all_time
  );
end;
$$;

revoke all on function public.admin_dashboard_metrics() from public, anon;
grant execute on function public.admin_dashboard_metrics() to authenticated;

-- 5. Booking payment webhook & notification diagnostics (admin-only)
create or replace function public.admin_get_booking_diagnostics(
  p_booking_id bigint
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_notifications jsonb;
  v_payment_events jsonb;
begin
  if not private.is_active_admin(v_uid) then
    raise exception 'Acceso exclusivo para administradores.' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(to_jsonb(n)), '[]'::jsonb)
  into v_notifications
  from (
    select
      nl.id,
      nl.channel,
      nl.event_type,
      nl.recipient,
      nl.status,
      nl.provider_message_id,
      nl.error_message,
      nl.created_at
    from public.notification_logs nl
    where nl.booking_id = p_booking_id
    order by nl.created_at desc
    limit 30
  ) n;

  select coalesce(jsonb_agg(to_jsonb(pe)), '[]'::jsonb)
  into v_payment_events
  from (
    select
      pwe.id,
      pwe.provider,
      pwe.topic,
      pwe.external_id,
      pwe.status,
      pwe.error_message,
      pwe.processed_at,
      pwe.created_at
    from public.payment_webhook_events pwe
    where pwe.booking_id = p_booking_id
    order by pwe.created_at desc
    limit 30
  ) pe;

  return jsonb_build_object(
    'notifications', v_notifications,
    'payment_events', v_payment_events
  );
end;
$$;

revoke all on function public.admin_get_booking_diagnostics(bigint) from public, anon;
grant execute on function public.admin_get_booking_diagnostics(bigint) to authenticated;

-- 6. Update admin_create_coupon to expose requires_auth & first_booking_only
drop function if exists public.admin_create_coupon(text, text, text, integer, integer, integer, bigint, timestamptz);

create or replace function public.admin_create_coupon(
  p_code text,
  p_description text,
  p_discount_type text,
  p_discount_value integer,
  p_min_booking_clp integer default 0,
  p_max_uses integer default null,
  p_workshop_id bigint default null,
  p_expires_at timestamptz default null,
  p_requires_auth boolean default false,
  p_first_booking_only boolean default false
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
  v_first_only boolean := coalesce(p_first_booking_only, false);
  v_req_auth boolean := coalesce(p_requires_auth, false) or coalesce(p_first_booking_only, false);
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
    requires_auth,
    first_booking_only,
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
    v_req_auth,
    v_first_only,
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
      'workshop_id', p_workshop_id,
      'requires_auth', v_req_auth,
      'first_booking_only', v_first_only
    )
  );

  return query select v_coupon_id, v_clean_code;
end;
$$;

revoke all on function public.admin_create_coupon(text, text, text, integer, integer, integer, bigint, timestamptz, boolean, boolean) from public, anon;
grant execute on function public.admin_create_coupon(text, text, text, integer, integer, integer, bigint, timestamptz, boolean, boolean) to authenticated;
