-- Bike ownership transfer workflow:
-- Allows cyclists to transfer an active bike (with its component statuses and
-- completed maintenance technical history, excluding personal/payment data)
-- to another active cyclist account on icibici.

create table if not exists public.bike_transfers (
  id bigint generated always as identity primary key,
  bike_id bigint not null references public.bikes(id) on delete cascade,
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  to_email text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'expired')),
  message text,
  expires_at timestamptz not null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_user_id <> to_user_id)
);

create unique index if not exists bike_transfers_one_pending_per_bike_idx
  on public.bike_transfers (bike_id)
  where status = 'pending';

create index if not exists bike_transfers_from_user_idx
  on public.bike_transfers (from_user_id, status);

create index if not exists bike_transfers_to_user_idx
  on public.bike_transfers (to_user_id, status);

drop trigger if exists bike_transfers_set_updated_at on public.bike_transfers;
create trigger bike_transfers_set_updated_at
  before update on public.bike_transfers
  for each row execute function private.set_updated_at();

alter table public.bike_transfers enable row level security;

grant select on public.bike_transfers to authenticated;

drop policy if exists "bike_transfers_participant_select" on public.bike_transfers;
create policy "bike_transfers_participant_select"
  on public.bike_transfers
  for select
  to authenticated
  using (
    (select auth.uid()) = from_user_id
    or (select auth.uid()) = to_user_id
  );

-- Read pending incoming/outgoing bike transfers for the signed-in user.
create or replace function public.get_my_pending_bike_transfers()
returns table (
  id bigint,
  direction text,
  bike_id bigint,
  to_email text,
  message text,
  expires_at timestamptz,
  created_at timestamptz,
  sender_name text,
  bike_nickname text,
  bike_brand text,
  bike_model text,
  bike_type_slug text,
  bike_brake_type text,
  bike_drivetrain_type text,
  bike_photo_path text,
  completed_services_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    bt.id,
    case
      when bt.to_user_id = auth.uid() then 'incoming'
      else 'outgoing'
    end as direction,
    bt.bike_id,
    bt.to_email,
    bt.message,
    bt.expires_at,
    bt.created_at,
    coalesce(nullif(trim(sender.full_name), ''), 'Un ciclista de icibici') as sender_name,
    b.nickname as bike_nickname,
    b.brand as bike_brand,
    b.model as bike_model,
    b.bike_type_slug,
    b.brake_type as bike_brake_type,
    b.drivetrain_type as bike_drivetrain_type,
    b.photo_path as bike_photo_path,
    (
      select count(*)
      from public.bookings bk
      where bk.bike_id = bt.bike_id
        and bk.status = 'completed'
    ) as completed_services_count
  from public.bike_transfers bt
  join public.bikes b on b.id = bt.bike_id
  join public.profiles sender on sender.id = bt.from_user_id
  where auth.uid() is not null
    and bt.status = 'pending'
    and bt.expires_at > now()
    and (bt.from_user_id = auth.uid() or bt.to_user_id = auth.uid())
  order by bt.created_at desc;
$$;

-- Read technical maintenance history (completed visits only, without personal or financial data)
-- for all bikes currently owned by the signed-in user.
create or replace function public.get_my_bikes_service_history()
returns table (
  booking_id bigint,
  bike_id bigint,
  service_label text,
  scheduled_date date,
  completed_at timestamptz,
  workshop_name text,
  workshop_commune_slug text,
  mechanic_notes text,
  is_previous_owner boolean,
  component_reports jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    bk.id as booking_id,
    bk.bike_id,
    bk.service_label,
    bk.scheduled_date,
    bk.completed_at,
    coalesce(w.name, 'Taller icibici') as workshop_name,
    coalesce(w.commune_slug, '') as workshop_commune_slug,
    bk.mechanic_notes,
    (bk.user_id is distinct from auth.uid()) as is_previous_owner,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'component_label', r.component_label,
            'status', r.status,
            'note', r.note
          )
          order by r.id
        )
        from public.booking_component_reports r
        where r.booking_id = bk.id
      ),
      '[]'::jsonb
    ) as component_reports
  from public.bookings bk
  join public.bikes b on b.id = bk.bike_id
  left join public.workshops w on w.id = bk.workshop_id
  where auth.uid() is not null
    and b.user_id = auth.uid()
    and bk.status = 'completed'
  order by coalesce(bk.completed_at, bk.scheduled_at) desc;
$$;

-- Initiate a bike transfer to another active cyclist account by email.
create or replace function public.initiate_bike_transfer(
  p_bike_id bigint,
  p_recipient_email text,
  p_message text default null
)
returns table (
  transfer_id bigint,
  recipient_name text,
  recipient_email text,
  sender_name text,
  bike_brand text,
  bike_model text,
  bike_nickname text,
  bike_type_slug text,
  expires_at timestamptz,
  completed_services_count bigint
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
  v_email text := lower(trim(coalesce(p_recipient_email, '')));
  v_bike public.bikes%rowtype;
  v_recipient record;
  v_sender_name text;
  v_completed_count bigint;
  v_transfer_id bigint;
  v_expires_at timestamptz;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para transferir una bicicleta.';
  end if;

  if v_email = '' or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Ingresa un correo electrónico válido.';
  end if;

  select *
  into v_bike
  from public.bikes
  where id = p_bike_id
    and user_id = v_uid
  for update;

  if not found then
    raise exception 'No encontramos esa bicicleta en tu cuenta.';
  end if;

  if v_bike.archived_at is not null then
    raise exception 'Restaura la bicicleta antes de transferirla.';
  end if;

  -- Close any expired pending request on this bike before checking uniqueness.
  update public.bike_transfers
  set
    status = 'expired',
    responded_at = now()
  where bike_id = p_bike_id
    and status = 'pending'
    and expires_at <= now();

  if exists (
    select 1
    from public.bike_transfers
    where bike_id = p_bike_id
      and status = 'pending'
  ) then
    raise exception 'Esta bicicleta ya tiene una transferencia pendiente.';
  end if;

  if exists (
    select 1
    from public.bookings
    where bike_id = p_bike_id
      and status in ('pending_payment', 'confirmed', 'received', 'ready_for_pickup')
  ) then
    raise exception 'No puedes transferir esta bicicleta mientras tenga una reserva activa.';
  end if;

  select
    u.id,
    u.email::text as email,
    p.role,
    p.is_suspended,
    p.full_name
  into v_recipient
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(u.email) = v_email
  limit 1;

  if not found then
    raise exception 'No encontramos una cuenta registrada en icibici con ese correo.';
  end if;

  if v_recipient.id = v_uid then
    raise exception 'No puedes transferirte una bicicleta a ti mismo.';
  end if;

  if v_recipient.role <> 'cyclist' then
    raise exception 'Solo puedes transferir bicicletas a cuentas de ciclista en icibici.';
  end if;

  if v_recipient.is_suspended then
    raise exception 'La cuenta de destino no está disponible para recibir transferencias.';
  end if;

  select coalesce(nullif(trim(full_name), ''), 'Un ciclista de icibici')
  into v_sender_name
  from public.profiles
  where id = v_uid;

  select count(*)
  into v_completed_count
  from public.bookings
  where bike_id = p_bike_id
    and status = 'completed';

  insert into public.bike_transfers (
    bike_id,
    from_user_id,
    to_user_id,
    to_email,
    status,
    message,
    expires_at
  )
  values (
    p_bike_id,
    v_uid,
    v_recipient.id,
    v_recipient.email,
    'pending',
    nullif(left(trim(coalesce(p_message, '')), 300), ''),
    now() + interval '7 days'
  )
  returning id, expires_at
  into v_transfer_id, v_expires_at;

  return query
  select
    v_transfer_id,
    coalesce(nullif(trim(v_recipient.full_name), ''), 'ciclista'),
    v_recipient.email,
    v_sender_name,
    v_bike.brand,
    v_bike.model,
    v_bike.nickname,
    v_bike.bike_type_slug,
    v_expires_at,
    v_completed_count;
end;
$$;

-- Accept or reject a pending bike transfer as the recipient.
create or replace function public.respond_bike_transfer(
  p_transfer_id bigint,
  p_accept boolean
)
returns table (
  outcome text,
  bike_id bigint,
  from_user_id uuid,
  to_user_id uuid,
  old_photo_path text,
  sender_email text,
  sender_name text,
  recipient_name text,
  bike_brand text,
  bike_model text,
  bike_nickname text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
  v_transfer public.bike_transfers%rowtype;
  v_bike public.bikes%rowtype;
  v_recipient_role text;
  v_recipient_suspended boolean;
  v_recipient_name text;
  v_sender_email text;
  v_sender_name text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para responder esta transferencia.';
  end if;

  select *
  into v_transfer
  from public.bike_transfers
  where id = p_transfer_id
    and to_user_id = v_uid
  for update;

  if not found then
    raise exception 'No encontramos esta solicitud de transferencia.';
  end if;

  if v_transfer.status <> 'pending' then
    raise exception 'Esta transferencia ya fue respondida o cancelada.';
  end if;

  if v_transfer.expires_at <= now() then
    update public.bike_transfers
    set
      status = 'expired',
      responded_at = now()
    where id = p_transfer_id;

    return query
    select
      'expired'::text,
      v_transfer.bike_id,
      v_transfer.from_user_id,
      v_transfer.to_user_id,
      null::text,
      null::text,
      null::text,
      null::text,
      null::text,
      null::text,
      null::text;
    return;
  end if;

  select *
  into v_bike
  from public.bikes
  where id = v_transfer.bike_id
  for update;

  if not found then
    raise exception 'La bicicleta asociada a esta transferencia ya no existe.';
  end if;

  select
    u.email::text,
    coalesce(nullif(trim(p.full_name), ''), 'ciclista')
  into v_sender_email, v_sender_name
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.id = v_transfer.from_user_id;

  select
    p.role,
    p.is_suspended,
    coalesce(nullif(trim(p.full_name), ''), 'Un ciclista de icibici')
  into v_recipient_role, v_recipient_suspended, v_recipient_name
  from public.profiles p
  where p.id = v_uid;

  if not p_accept then
    update public.bike_transfers
    set
      status = 'rejected',
      responded_at = now()
    where id = p_transfer_id;

    return query
    select
      'rejected'::text,
      v_transfer.bike_id,
      v_transfer.from_user_id,
      v_transfer.to_user_id,
      v_bike.photo_path,
      v_sender_email,
      v_sender_name,
      v_recipient_name,
      v_bike.brand,
      v_bike.model,
      v_bike.nickname;
    return;
  end if;

  if v_recipient_role <> 'cyclist' or coalesce(v_recipient_suspended, true) then
    raise exception 'Tu cuenta no está habilitada para recibir esta bicicleta.';
  end if;

  if v_bike.user_id <> v_transfer.from_user_id or v_bike.archived_at is not null then
    raise exception 'Esta bicicleta ya no está disponible para transferir.';
  end if;

  if exists (
    select 1
    from public.bookings
    where bike_id = v_bike.id
      and status in ('pending_payment', 'confirmed', 'received', 'ready_for_pickup')
  ) then
    raise exception 'La bicicleta tiene una reserva activa pendiente y aún no puede transferirse.';
  end if;

  update public.bikes
  set
    user_id = v_uid,
    strava_gear_id = null,
    archived_at = null
  where id = v_bike.id;

  update public.bike_component_statuses
  set user_id = v_uid
  where bike_id = v_bike.id;

  update public.bike_transfers
  set
    status = 'accepted',
    responded_at = now()
  where id = p_transfer_id;

  return query
  select
    'accepted'::text,
    v_transfer.bike_id,
    v_transfer.from_user_id,
    v_transfer.to_user_id,
    v_bike.photo_path,
    v_sender_email,
    v_sender_name,
    v_recipient_name,
    v_bike.brand,
    v_bike.model,
    v_bike.nickname;
end;
$$;

-- Allow the sender to cancel an outgoing pending bike transfer.
create or replace function public.cancel_bike_transfer(p_transfer_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para cancelar esta transferencia.';
  end if;

  update public.bike_transfers
  set
    status = 'cancelled',
    responded_at = now()
  where id = p_transfer_id
    and from_user_id = v_uid
    and status = 'pending'
    and expires_at > now();

  if not found then
    raise exception 'No encontramos una transferencia pendiente para cancelar.';
  end if;
end;
$$;

revoke all on function public.get_my_pending_bike_transfers() from public, anon;
grant execute on function public.get_my_pending_bike_transfers() to authenticated;

revoke all on function public.get_my_bikes_service_history() from public, anon;
grant execute on function public.get_my_bikes_service_history() to authenticated;

revoke all on function public.initiate_bike_transfer(bigint, text, text) from public, anon;
grant execute on function public.initiate_bike_transfer(bigint, text, text) to authenticated;

revoke all on function public.respond_bike_transfer(bigint, boolean) from public, anon;
grant execute on function public.respond_bike_transfer(bigint, boolean) to authenticated;

revoke all on function public.cancel_bike_transfer(bigint) from public, anon;
grant execute on function public.cancel_bike_transfer(bigint) to authenticated;
