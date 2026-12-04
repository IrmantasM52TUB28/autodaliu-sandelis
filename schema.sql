-- Vykdyk Supabase projekto SQL Editor lange.
-- Lentelės privačios: kiekvienas prisijungęs vartotojas mato tik savo įrašus.

create extension if not exists pgcrypto;

create table if not exists public.cars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  make text not null,
  model text not null,
  year integer,
  engine text,
  vin text,
  purchase_price numeric(12,2) not null default 0,
  fuel text,
  transmission text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  description text,
  created_at timestamptz not null default now(),
  unique(user_id, code)
);

create table if not exists public.parts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  car_id uuid not null references public.cars(id) on delete restrict,
  name text not null,
  oem text,
  condition text,
  price numeric(12,2) not null default 0,
  location_code text,
  notes text,
  photo_path text,
  status text not null default 'available' check (status in ('available','sold')),
  sold_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists cars_user_idx on public.cars(user_id);
create index if not exists parts_user_idx on public.parts(user_id);
create index if not exists parts_oem_idx on public.parts(oem);
create index if not exists locations_user_idx on public.locations(user_id);

alter table public.cars enable row level security;
alter table public.locations enable row level security;
alter table public.parts enable row level security;

drop policy if exists "cars_select_own" on public.cars;
create policy "cars_select_own" on public.cars for select to authenticated using (auth.uid() = user_id);
drop policy if exists "cars_insert_own" on public.cars;
create policy "cars_insert_own" on public.cars for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "cars_update_own" on public.cars;
create policy "cars_update_own" on public.cars for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "cars_delete_own" on public.cars;
create policy "cars_delete_own" on public.cars for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "locations_select_own" on public.locations;
create policy "locations_select_own" on public.locations for select to authenticated using (auth.uid() = user_id);
drop policy if exists "locations_insert_own" on public.locations;
create policy "locations_insert_own" on public.locations for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "locations_update_own" on public.locations;
create policy "locations_update_own" on public.locations for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "locations_delete_own" on public.locations;
create policy "locations_delete_own" on public.locations for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "parts_select_own" on public.parts;
create policy "parts_select_own" on public.parts for select to authenticated using (auth.uid() = user_id);
drop policy if exists "parts_insert_own" on public.parts;
create policy "parts_insert_own" on public.parts for insert to authenticated with check (
  auth.uid() = user_id and exists(select 1 from public.cars c where c.id = car_id and c.user_id = auth.uid())
);
drop policy if exists "parts_update_own" on public.parts;
create policy "parts_update_own" on public.parts for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "parts_delete_own" on public.parts;
create policy "parts_delete_own" on public.parts for delete to authenticated using (auth.uid() = user_id);

-- Privačių detalių nuotraukų saugykla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('part-photos', 'part-photos', false, 8388608, array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do update set public=false, file_size_limit=8388608;

drop policy if exists "part_photos_select_own" on storage.objects;
create policy "part_photos_select_own" on storage.objects for select to authenticated
using (bucket_id = 'part-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "part_photos_insert_own" on storage.objects;
create policy "part_photos_insert_own" on storage.objects for insert to authenticated
with check (bucket_id = 'part-photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "part_photos_delete_own" on storage.objects;
create policy "part_photos_delete_own" on storage.objects for delete to authenticated
using (bucket_id = 'part-photos' and (storage.foldername(name))[1] = auth.uid()::text);
