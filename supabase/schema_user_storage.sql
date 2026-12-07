-- ============================================================
-- JokiLaporan.id — User Storage (Cross-Device Sync)
-- Jalankan di Supabase Dashboard > SQL Editor
-- ============================================================

-- Tabel penyimpanan per-user (kunci: user_id + key)
create table if not exists public.user_storage (
  user_id  uuid        not null,
  key      text        not null,
  value    jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Otomatis update timestamp saat baris diubah
create or replace function public.set_user_storage_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_storage_updated_at on public.user_storage;
create trigger user_storage_updated_at
before update on public.user_storage
for each row execute function public.set_user_storage_updated_at();

-- Row Level Security: setiap user hanya bisa akses datanya sendiri
alter table public.user_storage enable row level security;

-- Policy: user bisa baca datanya sendiri
drop policy if exists "user_storage_select" on public.user_storage;
create policy "user_storage_select"
  on public.user_storage for select
  using (auth.uid() = user_id);

-- Policy: user bisa insert/update datanya sendiri
drop policy if exists "user_storage_upsert" on public.user_storage;
create policy "user_storage_upsert"
  on public.user_storage for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_storage_update" on public.user_storage;
create policy "user_storage_update"
  on public.user_storage for update
  using (auth.uid() = user_id);

-- Policy: user bisa hapus datanya sendiri
drop policy if exists "user_storage_delete" on public.user_storage;
create policy "user_storage_delete"
  on public.user_storage for delete
  using (auth.uid() = user_id);

-- Index untuk query cepat
create index if not exists user_storage_user_id_idx on public.user_storage(user_id);
create index if not exists user_storage_updated_at_idx on public.user_storage(updated_at);
