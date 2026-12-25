-- Tambahan kolom username pada amanah_cabang (pola username-only seperti Ammu: @iqiraati.local).
-- Migrasi baru yang idempoten tanpa mengubah migrasi awal.

alter table public.amanah_cabang
  add column if not exists username text;

update public.amanah_cabang
set username = lower(split_part(surel, '@', 1))
where username is null and surel is not null and surel <> '';

create unique index if not exists idx_amanah_cabang_username
  on public.amanah_cabang (lower(username))
  where username is not null;

-- Perbarui helper RLS agar mengenali akun lewat user_id, surel lengkap,
-- atau username khusus untuk alamat internal `@iqiraati.local`.
create or replace function public.adalah_amanah_aktif()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and (
      not exists (select 1 from public.amanah_cabang where status = 'aktif')
      or exists (
        select 1
        from public.amanah_cabang a
        where a.status = 'aktif'
          and (
            a.user_id = auth.uid()
            or lower(a.surel) = lower(coalesce(auth.jwt() ->> 'email', ''))
            or (
              lower(coalesce(auth.jwt() ->> 'email', '')) like '%@iqiraati.local'
              and lower(coalesce(a.username, '')) = lower(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1))
            )
          )
      )
    );
$$;
