-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor.
-- Service-role key hanya boleh disimpan sebagai environment variable server.

create table if not exists public.app_storage (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.set_app_storage_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_storage_updated_at on public.app_storage;
create trigger app_storage_updated_at
before update on public.app_storage
for each row execute function public.set_app_storage_updated_at();

-- Semua akses aplikasi melewati /api/storage di server.
alter table public.app_storage enable row level security;

