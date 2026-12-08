-- Fix PL/pgSQL RETURNS TABLE output parameter vs column ambiguity (#variable_conflict use_column)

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
#variable_conflict use_column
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
  where r.workshop_id = v_booking.workshop_id;

  update public.workshops w
  set rating_avg = coalesce(v_avg, w.rating_avg),
      review_count = coalesce(v_count, w.review_count)
  where w.id = v_booking.workshop_id;

  return query select v_review_id, v_overall;
end;
$$;
