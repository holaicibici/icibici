-- Public bike-photos Storage bucket with 512 KiB cap (app optimizes to <= 350 KB)
-- and owner-scoped RLS policies for cyclist bicycle photos.

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'bike-photos',
  'bike-photos',
  true,
  524288,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "bike_photos_public_read" on storage.objects;
create policy "bike_photos_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'bike-photos');

drop policy if exists "bike_photos_owner_insert" on storage.objects;
create policy "bike_photos_owner_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'bike-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "bike_photos_owner_update" on storage.objects;
create policy "bike_photos_owner_update"
  on storage.objects
  for update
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
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'bike-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
