-- supabase/schema.sql
-- Jalankan SQL ini di Supabase SQL Editor untuk mengaktifkan database + keamanan RLS.

create table if not exists public.portfolio_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_state enable row level security;

-- Pengunjung publik hanya boleh membaca (SELECT)
create policy "Public read portfolio_state"
  on public.portfolio_state
  for select
  to anon, authenticated
  using (true);

-- Hanya Admin yang sudah login (authenticated) yang boleh mengubah data
create policy "Authenticated admin insert"
  on public.portfolio_state
  for insert
  to authenticated
  with check (true);

create policy "Authenticated admin update"
  on public.portfolio_state
  for update
  to authenticated
  using (true)
  with check (true);

-- Storage bucket untuk foto, logo perusahaan, dan video
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;

create policy "Public read portfolio-media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'portfolio-media');

create policy "Authenticated admin upload portfolio-media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'portfolio-media');

create policy "Authenticated admin delete portfolio-media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'portfolio-media');
