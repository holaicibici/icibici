-- Phase 2: Catalogs, profiles, bikes, component templates/statuses, storage, and RLS

create schema if not exists private;

-- 1. Public read-only catalogs
create table if not exists public.bike_types (
  slug text primary key,
  label text not null,
  description text not null,
  sort_order smallint not null
);

create table if not exists public.communes (
  slug text primary key,
  label text not null,
  region text not null default 'Región Metropolitana',
  active boolean not null default true,
  sort_order smallint not null
);

create table if not exists public.service_catalog (
  slug text primary key,
  label text not null,
  category_slug text not null,
  category_label text not null,
  estimated_delivery_default text not null,
  short_description text not null,
  sort_order smallint not null
);

create table if not exists public.component_templates (
  id bigint generated always as identity primary key,
  bike_type_slug text not null references public.bike_types(slug) on delete cascade,
  component_key text not null,
  label text not null,
  recommended_interval_months smallint not null check (recommended_interval_months > 0),
  recommended_interval_km integer check (recommended_interval_km is null or recommended_interval_km > 0),
  sort_order smallint not null,
  unique (bike_type_slug, component_key)
);

create index if not exists component_templates_bike_type_slug_idx
  on public.component_templates (bike_type_slug);

-- Seed catalogs idempotently
insert into public.bike_types (slug, label, description, sort_order) values
  ('urbana', 'Urbana', 'Traslados diarios y paseo en ciudad', 1),
  ('ruta', 'Ruta', 'Asfalto, velocidad y fondo', 2),
  ('mtb', 'MTB', 'Cerro, senderos y suspensión', 3),
  ('gravel', 'Gravel', 'Mixto entre asfalto y tierra', 4),
  ('electrica', 'Eléctrica', 'Asistencia al pedaleo y e-bike', 5),
  ('triatlon', 'Triatlón', 'Contrarreloj y aerodinámica', 6)
on conflict (slug) do update set
  label = excluded.label,
  description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.communes (slug, label, region, active, sort_order) values
  ('providencia', 'Providencia', 'Región Metropolitana', true, 1),
  ('nunoa', 'Ñuñoa', 'Región Metropolitana', true, 2),
  ('las-condes', 'Las Condes', 'Región Metropolitana', true, 3),
  ('santiago-centro', 'Santiago Centro', 'Región Metropolitana', true, 4),
  ('vitacura', 'Vitacura', 'Región Metropolitana', true, 5),
  ('la-reina', 'La Reina', 'Región Metropolitana', true, 6)
on conflict (slug) do update set
  label = excluded.label,
  region = excluded.region,
  active = excluded.active,
  sort_order = excluded.sort_order;

insert into public.service_catalog (
  slug, label, category_slug, category_label, estimated_delivery_default, short_description, sort_order
) values
  ('mantencion-general', 'Mantención general', 'mantencion', 'Mantención', '24 horas', 'Limpieza y lubricación de transmisión, ajuste de cambios y frenos, y revisión de aprietes.', 1),
  ('revision-y-diagnostico', 'Revisión y diagnóstico', 'mantencion', 'Mantención', 'En el día', 'Inspección técnica completa para identificar desgaste o fallas antes de reparar.', 2),
  ('revision-de-frenos', 'Revisión de frenos', 'frenos', 'Frenos', 'En el día', 'Regulación de calipers, centrado de disco o zapatas y verificación de pastillas.', 3),
  ('purga-de-frenos-hidraulicos', 'Purga de frenos hidráulicos', 'frenos', 'Frenos', '24 horas', 'Renovación de fluido hidráulico y eliminación de aire en el circuito.', 4),
  ('ajuste-de-cambios', 'Ajuste de cambios', 'transmision', 'Transmisión', 'En el día', 'Calibración de desviadores, tensión de piola o ajuste electrónico y fusible.', 5),
  ('cambio-de-cadena', 'Cambio de cadena', 'transmision', 'Transmisión', 'En el día', 'Reemplazo de cadena según velocidades y medición de desgaste en cassette.', 6),
  ('cambio-de-neumatico-o-camara', 'Cambio de neumático o cámara', 'ruedas-y-neumaticos', 'Ruedas y neumáticos', 'En el día', 'Montaje de cámara o neumático nuevo, revisión de fondo de llanta y presión.', 7),
  ('centrado-de-rueda', 'Centrado de rueda', 'ruedas-y-neumaticos', 'Ruedas y neumáticos', '24 horas', 'Tensión de rayos y corrección de desviación lateral y radial.', 8),
  ('cambio-de-rueda', 'Cambio de rueda', 'ruedas-y-neumaticos', 'Ruedas y neumáticos', 'En el día', 'Instalación de rueda completa con ajuste de freno y transmisión.', 9),
  ('servicio-de-suspension', 'Servicio de suspensión', 'suspension', 'Suspensión', '48 horas', 'Mantención de botellas, cambio de aceite y revisión de retenes en horquilla.', 10)
on conflict (slug) do update set
  label = excluded.label,
  category_slug = excluded.category_slug,
  category_label = excluded.category_label,
  estimated_delivery_default = excluded.estimated_delivery_default,
  short_description = excluded.short_description,
  sort_order = excluded.sort_order;

insert into public.component_templates (
  bike_type_slug, component_key, label, recommended_interval_months, recommended_interval_km, sort_order
) values
  -- Urbana
  ('urbana', 'pastillas_delanteras', 'Pastillas de freno delanteras', 6, 1500, 1),
  ('urbana', 'pastillas_traseras', 'Pastillas de freno traseras', 6, 1500, 2),
  ('urbana', 'cadena', 'Cadena', 12, 2500, 3),
  ('urbana', 'cassette', 'Cassette / piñón', 24, 5000, 4),
  ('urbana', 'neumaticos', 'Neumáticos', 18, 4000, 5),
  ('urbana', 'luces_reflectantes', 'Luces y reflectantes', 6, null, 6),
  -- Ruta
  ('ruta', 'pastillas_delanteras', 'Pastillas o zapatas delanteras', 6, 2500, 1),
  ('ruta', 'pastillas_traseras', 'Pastillas o zapatas traseras', 6, 2500, 2),
  ('ruta', 'cadena', 'Cadena', 6, 3000, 3),
  ('ruta', 'cassette', 'Cassette', 12, 7000, 4),
  ('ruta', 'cinta_manubrio', 'Cinta de manubrio y cables', 12, null, 5),
  ('ruta', 'neumaticos', 'Neumáticos', 12, 4000, 6),
  -- MTB
  ('mtb', 'pastillas_delanteras', 'Pastillas de freno delanteras', 4, 1200, 1),
  ('mtb', 'pastillas_traseras', 'Pastillas de freno traseras', 4, 1200, 2),
  ('mtb', 'cadena', 'Cadena', 6, 1800, 3),
  ('mtb', 'cassette', 'Cassette', 12, 4500, 4),
  ('mtb', 'horquilla', 'Suspensión / horquilla', 6, null, 5),
  ('mtb', 'neumaticos', 'Neumáticos / sellante tubeless', 6, 2500, 6),
  -- Gravel
  ('gravel', 'pastillas_delanteras', 'Pastillas de freno delanteras', 6, 1800, 1),
  ('gravel', 'pastillas_traseras', 'Pastillas de freno traseras', 6, 1800, 2),
  ('gravel', 'cadena', 'Cadena', 6, 2200, 3),
  ('gravel', 'cassette', 'Cassette', 12, 5500, 4),
  ('gravel', 'neumaticos', 'Neumáticos / sellante', 9, 3200, 5),
  ('gravel', 'direccion', 'Rodamientos de dirección y motor', 12, null, 6),
  -- Eléctrica
  ('electrica', 'pastillas_delanteras', 'Pastillas de freno delanteras', 4, 1200, 1),
  ('electrica', 'pastillas_traseras', 'Pastillas de freno traseras', 4, 1200, 2),
  ('electrica', 'cadena', 'Cadena reforzada e-bike', 6, 2000, 3),
  ('electrica', 'cassette', 'Cassette', 12, 4000, 4),
  ('electrica', 'sistema_electrico', 'Batería, cableado y sensor', 6, null, 5),
  ('electrica', 'neumaticos', 'Neumáticos', 12, 3500, 6),
  -- Triatlón
  ('triatlon', 'pastillas_delanteras', 'Pastillas o zapatas delanteras', 6, 2500, 1),
  ('triatlon', 'pastillas_traseras', 'Pastillas o zapatas traseras', 6, 2500, 2),
  ('triatlon', 'cadena', 'Cadena', 6, 2800, 3),
  ('triatlon', 'cassette', 'Cassette', 12, 6500, 4),
  ('triatlon', 'acople_aerodinamico', 'Ajuste y apriete de acoples', 6, null, 5),
  ('triatlon', 'neumaticos', 'Neumáticos', 12, 3500, 6)
on conflict (bike_type_slug, component_key) do update set
  label = excluded.label,
  recommended_interval_months = excluded.recommended_interval_months,
  recommended_interval_km = excluded.recommended_interval_km,
  sort_order = excluded.sort_order;

-- 2. User profiles & bikes
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'cyclist' check (role in ('cyclist', 'workshop', 'admin')),
  full_name text not null default '',
  phone text,
  preferred_commune_slug text references public.communes(slug) on delete set null,
  preferred_notification_channel text not null default 'email' check (preferred_notification_channel in ('email', 'whatsapp', 'both')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_preferred_commune_slug_idx
  on public.profiles (preferred_commune_slug);

create table if not exists public.bikes (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  nickname text,
  brand text not null,
  model text,
  bike_type_slug text not null references public.bike_types(slug),
  brake_type text not null default 'no_se' check (brake_type in ('mecanico', 'hidraulico', 'no_se')),
  drivetrain_type text not null default 'no_se' check (drivetrain_type in ('mecanica', 'electronica', 'no_se')),
  photo_path text,
  odometer_km integer check (odometer_km is null or odometer_km >= 0),
  strava_gear_id text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bikes_user_id_idx
  on public.bikes (user_id);

create index if not exists bikes_bike_type_slug_idx
  on public.bikes (bike_type_slug);

create index if not exists bikes_user_active_idx
  on public.bikes (user_id)
  where archived_at is null;

create table if not exists public.bike_component_statuses (
  id bigint generated always as identity primary key,
  bike_id bigint not null references public.bikes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  component_key text not null,
  component_label text not null,
  status text not null check (status in ('bien', 'revisar_pronto', 'cambiar_ahora')),
  note text,
  workshop_name text,
  checked_at timestamptz not null default now(),
  unique (bike_id, component_key)
);

create index if not exists bike_component_statuses_bike_id_idx
  on public.bike_component_statuses (bike_id);

create index if not exists bike_component_statuses_user_id_idx
  on public.bike_component_statuses (user_id);

-- 3. Functions and triggers in private schema
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.prevent_role_escalation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and new.role is distinct from old.role then
    raise exception 'No tienes permisos para modificar el rol de tu cuenta.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    'cyclist',
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function private.set_updated_at() from public, anon, authenticated;
revoke execute on function private.prevent_role_escalation() from public, anon, authenticated;
revoke execute on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists profiles_prevent_role_escalation on public.profiles;
create trigger profiles_prevent_role_escalation
  before update on public.profiles
  for each row execute function private.prevent_role_escalation();

drop trigger if exists bikes_set_updated_at on public.bikes;
create trigger bikes_set_updated_at
  before update on public.bikes
  for each row execute function private.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 4. Storage buckets & policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('workshop-photos', 'workshop-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('bike-photos', 'bike-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "workshop_photos_public_read" on storage.objects;
create policy "workshop_photos_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'workshop-photos');

drop policy if exists "bike_photos_owner_select" on storage.objects;
create policy "bike_photos_owner_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'bike-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "bike_photos_owner_insert" on storage.objects;
create policy "bike_photos_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'bike-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "bike_photos_owner_update" on storage.objects;
create policy "bike_photos_owner_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'bike-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'bike-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "bike_photos_owner_delete" on storage.objects;
create policy "bike_photos_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'bike-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 5. Explicit GRANTs & RLS policies on public tables
grant select on public.bike_types, public.communes, public.service_catalog, public.component_templates
  to anon, authenticated;

grant select, insert, update on public.profiles, public.bikes
  to authenticated;

grant select on public.bike_component_statuses
  to authenticated;

grant usage, select on all sequences in schema public
  to authenticated;

alter table public.bike_types enable row level security;
alter table public.communes enable row level security;
alter table public.service_catalog enable row level security;
alter table public.component_templates enable row level security;
alter table public.profiles enable row level security;
alter table public.bikes enable row level security;
alter table public.bike_component_statuses enable row level security;

drop policy if exists "bike_types_public_select" on public.bike_types;
create policy "bike_types_public_select"
  on public.bike_types for select
  to anon, authenticated
  using (true);

drop policy if exists "communes_public_select" on public.communes;
create policy "communes_public_select"
  on public.communes for select
  to anon, authenticated
  using (true);

drop policy if exists "service_catalog_public_select" on public.service_catalog;
create policy "service_catalog_public_select"
  on public.service_catalog for select
  to anon, authenticated
  using (true);

drop policy if exists "component_templates_public_select" on public.component_templates;
create policy "component_templates_public_select"
  on public.component_templates for select
  to anon, authenticated
  using (true);

drop policy if exists "profiles_owner_select" on public.profiles;
create policy "profiles_owner_select"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_owner_insert" on public.profiles;
create policy "profiles_owner_insert"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id and role = 'cyclist');

drop policy if exists "profiles_owner_update" on public.profiles;
create policy "profiles_owner_update"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "bikes_owner_select" on public.bikes;
create policy "bikes_owner_select"
  on public.bikes for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "bikes_owner_insert" on public.bikes;
create policy "bikes_owner_insert"
  on public.bikes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "bikes_owner_update" on public.bikes;
create policy "bikes_owner_update"
  on public.bikes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "bike_component_statuses_owner_select" on public.bike_component_statuses;
create policy "bike_component_statuses_owner_select"
  on public.bike_component_statuses for select
  to authenticated
  using ((select auth.uid()) = user_id);
