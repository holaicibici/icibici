-- Fix ambiguous column reference with RETURNS TABLE output params in reschedule_booking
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
  from public.bookings b
  where b.id = p_booking_id
    and (
      (auth.uid() is not null and b.user_id = auth.uid())
      or (p_guest_token is not null and b.guest_token = p_guest_token)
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
  from public.workshops w
  where w.id = v_booking.workshop_id
    and w.status = 'approved'
  for update;

  if not found then
    raise exception 'El taller no está disponible en este momento.';
  end if;

  if exists (
    select 1
    from public.workshop_blocked_dates bd
    where bd.workshop_id = v_booking.workshop_id
      and bd.blocked_date = p_new_date
  ) then
    raise exception 'La nueva fecha seleccionada está bloqueada por el taller.';
  end if;

  select ws.capacity into v_schedule_capacity
  from public.workshop_schedules ws
  where ws.workshop_id = v_booking.workshop_id
    and ws.day_of_week = extract(dow from p_new_date)::smallint
    and ws.slot_time = p_new_time
    and ws.active = true;

  if not found then
    raise exception 'El nuevo bloque horario no está habilitado por el taller.';
  end if;

  v_new_scheduled_at := (p_new_date + p_new_time) at time zone 'America/Santiago';

  if v_new_scheduled_at < (now() + make_interval(hours => v_workshop.min_advance_hours::integer)) then
    raise exception 'El nuevo horario debe tener al menos % horas de anticipación.', v_workshop.min_advance_hours;
  end if;

  select count(*)::integer into v_day_count
  from public.bookings b
  where b.workshop_id = v_booking.workshop_id
    and b.scheduled_date = p_new_date
    and b.id <> v_booking.id
    and b.status in ('confirmed', 'received', 'ready_for_pickup');

  if v_day_count >= v_workshop.max_daily_bikes then
    raise exception 'El taller completó su cupo diario para esa nueva fecha.';
  end if;

  select count(*)::integer into v_slot_count
  from public.bookings b
  where b.workshop_id = v_booking.workshop_id
    and b.scheduled_date = p_new_date
    and b.scheduled_time = p_new_time
    and b.id <> v_booking.id
    and b.status in ('confirmed', 'received', 'ready_for_pickup');

  if v_slot_count >= v_schedule_capacity then
    raise exception 'Ese bloque horario ya no tiene cupos disponibles.';
  end if;

  update public.bookings b
  set scheduled_date = p_new_date,
      scheduled_time = p_new_time,
      scheduled_at = v_new_scheduled_at,
      reschedule_count = v_booking.reschedule_count + 1
  where b.id = v_booking.id;

  return query
  select v_booking.id, p_new_date, p_new_time, (v_booking.reschedule_count + 1)::smallint;
end;
$$;
