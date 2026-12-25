-- Hak akses tabel untuk Data API: situs dan aplikasi guru membaca isi terbitan,
-- Amanah Cabang yang terdaftar aktif menulisnya. RLS saja tidak cukup: tanpa GRANT,
-- Postgres menolak lebih dulu (42501) dan suntingan Amanah tidak pernah sampai ke pembaca.
-- Idempoten. Dijalankan Boss lewat `supabase db push`, sebelum deploy situs.

-- ============================================================================
-- 1. PENJAGA TULIS
-- ============================================================================
-- Akun harus terdaftar aktif di amanah_cabang (user_id, surel, atau username @iqiraati.local).
-- Selama daftar itu masih kosong, hanya akun Auth pertama yang boleh mengisinya.
create or replace function public.adalah_amanah_aktif()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and case
      when exists (select 1 from public.amanah_cabang where status = 'aktif') then exists (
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
      else auth.uid() = (
        select u.id
        from auth.users u
        where u.deleted_at is null
          and not coalesce(u.is_anonymous, false)
        order by u.created_at, u.id
        limit 1
      )
    end;
$$;

revoke all on function public.adalah_amanah_aktif() from public, anon;
grant execute on function public.adalah_amanah_aktif() to authenticated, service_role;

-- ============================================================================
-- 2. MULAI DARI NOL AGAR HASILNYA SAMA DI PROYEK MANA PUN
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;

revoke all on table
  public.amanah_cabang,
  public.pengaturan_web,
  public.pengaturan_web_riwayat,
  public.agenda,
  public.artikel,
  public.album_dokumentasi,
  public.waqaf_halaman,
  public.waqaf_riwayat,
  public.qari_murottal,
  public.web_kunjungan_harian,
  public.web_kunjungan_detail,
  public.web_kunjungan_sidik
from anon, authenticated;

-- ============================================================================
-- 3. PEMBACA (TANPA LOGIN): HANYA MEMBACA ISI TERBITAN
-- ============================================================================
grant select on table
  public.agenda,
  public.artikel,
  public.album_dokumentasi,
  public.qari_murottal
to anon;

-- Per kolom, supaya nama akun penyunting (diperbarui_oleh) tidak ikut terbaca umum
grant select (id, versi, data, diperbarui_pada) on public.pengaturan_web to anon;
grant select (halaman, tanda, diperbarui_pada) on public.waqaf_halaman to anon;

-- ============================================================================
-- 4. AKUN MASUK: BARIS MANA YANG BOLEH DITULIS TETAP DITENTUKAN RLS
-- ============================================================================
-- SELECT penuh wajib ada: upsert membaca kolom lewat EXCLUDED
grant select, insert, update, delete on table
  public.amanah_cabang,
  public.pengaturan_web,
  public.agenda,
  public.artikel,
  public.album_dokumentasi,
  public.waqaf_halaman,
  public.waqaf_riwayat,
  public.qari_murottal
to authenticated;

grant select, insert, delete on table public.pengaturan_web_riwayat to authenticated;

grant select on table
  public.web_kunjungan_harian,
  public.web_kunjungan_detail
to authenticated;

-- ============================================================================
-- 5. SERVICE ROLE (SINKRON ANTARSERVER, TIDAK PERNAH DIPAKAI DI PERAMBAN)
-- ============================================================================
grant all on table
  public.amanah_cabang,
  public.pengaturan_web,
  public.pengaturan_web_riwayat,
  public.agenda,
  public.artikel,
  public.album_dokumentasi,
  public.waqaf_halaman,
  public.waqaf_riwayat,
  public.qari_murottal,
  public.web_kunjungan_harian,
  public.web_kunjungan_detail,
  public.web_kunjungan_sidik
to service_role;
