-- Skema awal i-Qiraati Cabang Sidoarjo (qiraatisidoarjo.com)
-- Migrasi idempoten dengan Row Level Security (RLS) ketat di seluruh tabel & Storage.
-- Dijalankan oleh Boss lewat `supabase db push` atau SQL Editor Dashboard Supabase.

-- ============================================================================
-- 1. AKUN AMANAH CABANG & FUNGSI PENJAGA RLS
-- ============================================================================
create table if not exists public.amanah_cabang (
  id text primary key,
  user_id uuid,
  nama text not null,
  surel text not null unique,
  peran text not null default 'Amanah Tashih',
  status text not null default 'aktif' check (status in ('aktif', 'nonaktif', 'menunggu')),
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now()
);

create index if not exists idx_amanah_cabang_surel on public.amanah_cabang (lower(surel));

-- Helper RLS: hanya akun Auth yang terdaftar aktif di amanah_cabang yang boleh mengubah data.
-- Bootstrap aman: jika belum ada satu pun baris aktif di amanah_cabang, akun Auth pertama
-- yang dibuat Boss di Supabase Dashboard langsung dapat masuk dan mendaftarkan Amanah Cabang.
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
          )
      )
    );
$$;

-- ============================================================================
-- 2. PENGATURAN WEB & RIWAYAT CADANGAN
-- ============================================================================
create table if not exists public.pengaturan_web (
  id text primary key default 'utama',
  versi integer not null default 2,
  data jsonb not null default '{}'::jsonb,
  diperbarui_pada timestamptz not null default now(),
  diperbarui_oleh text
);

create table if not exists public.pengaturan_web_riwayat (
  id text primary key,
  disimpan_pada timestamptz not null default now(),
  ringkasan text not null default '',
  data jsonb not null default '{}'::jsonb,
  disimpan_oleh text
);

create index if not exists idx_pengaturan_web_riwayat_waktu
  on public.pengaturan_web_riwayat (disimpan_pada desc);

-- ============================================================================
-- 3. KALENDER AGENDA (AGENDA UMUM & AGENDA KORCAM)
-- ============================================================================
create table if not exists public.agenda (
  id text primary key,
  judul text not null,
  mulai date not null,
  akhir date not null,
  jam text not null default '',
  tempat text not null default '',
  peserta text not null default '',
  catatan text not null default '',
  jenis text not null default 'umum' check (jenis in ('umum', 'korcam')),
  korcam text,
  diperbarui_pada timestamptz not null default now()
);

create index if not exists idx_agenda_mulai_jenis on public.agenda (mulai, jenis);

-- ============================================================================
-- 4. ARTIKEL & KAJIAN
-- ============================================================================
create table if not exists public.artikel (
  id text primary key,
  slug text not null unique,
  judul text not null,
  kategori text not null default 'Kajian',
  tanggal date not null,
  waktu_baca text not null default '3 menit baca',
  ringkasan text not null default '',
  isi jsonb not null default '[]'::jsonb,
  isi_html text not null default '',
  penulis text,
  penulis_keterangan text,
  penulis_foto_url text,
  gambar_url text,
  unggulan boolean not null default false,
  referensi jsonb not null default '[]'::jsonb,
  ringkas_daftar jsonb not null default '[]'::jsonb,
  tautan_terkait jsonb,
  status text not null default 'draf' check (status in ('draf', 'terbit')),
  diperbarui_pada timestamptz not null default now()
);

create index if not exists idx_artikel_status_tanggal on public.artikel (status, tanggal desc);

-- ============================================================================
-- 5. ALBUM DOKUMENTASI
-- ============================================================================
create table if not exists public.album_dokumentasi (
  slug text primary key,
  judul text not null,
  kategori text not null default 'Pembinaan',
  tanggal_mulai date not null,
  tanggal_akhir date not null,
  tempat text not null default '',
  ringkasan text not null default '',
  sampul_url text not null default '',
  warna_sampul text not null default 'tembaga',
  foto jsonb not null default '[]'::jsonb,
  diperbarui_pada timestamptz not null default now()
);

create index if not exists idx_album_tanggal on public.album_dokumentasi (tanggal_mulai desc);

-- ============================================================================
-- 6. AL-QUR'AN WAQAF IBTIDA' (TANDA HALAMAN & RIWAYAT TERBIT)
-- ============================================================================
create table if not exists public.waqaf_halaman (
  halaman integer primary key check (halaman between 1 and 604),
  tanda jsonb not null default '[]'::jsonb,
  diperbarui_pada timestamptz not null default now(),
  diperbarui_oleh text
);

create table if not exists public.waqaf_riwayat (
  id text primary key,
  halaman integer not null check (halaman between 1 and 604),
  oleh text not null,
  waktu text not null,
  ringkas text not null,
  catatan text not null default '',
  snapshot jsonb not null default '[]'::jsonb,
  aktif boolean not null default false,
  dibuat_pada timestamptz not null default now()
);

create index if not exists idx_waqaf_riwayat_halaman on public.waqaf_riwayat (halaman, dibuat_pada desc);

-- ============================================================================
-- 7. DAFTAR QARI MUROTTAL
-- ============================================================================
create table if not exists public.qari_murottal (
  id text primary key,
  nama text not null,
  aktif boolean not null default true,
  bawaan boolean not null default false,
  urutan integer not null default 0,
  diperbarui_pada timestamptz not null default now()
);

create index if not exists idx_qari_urutan on public.qari_murottal (urutan asc);

-- ============================================================================
-- 8. ANALITIK PENGUNJUNG (TANPA IP MENTAH, ANTI-BOT, 1 UNIK/HARI WIB)
-- ============================================================================
create table if not exists public.web_kunjungan_harian (
  tanggal date primary key,
  pengunjung_unik integer not null default 0,
  tayangan integer not null default 0,
  perangkat_hp integer not null default 0,
  perangkat_desktop integer not null default 0,
  diperbarui_pada timestamptz not null default now()
);

create table if not exists public.web_kunjungan_detail (
  tanggal date not null,
  jalur text not null,
  sumber text not null,
  tayangan integer not null default 0,
  primary key (tanggal, jalur, sumber)
);

create table if not exists public.web_kunjungan_sidik (
  tanggal date not null,
  sidik text not null,
  dibuat_pada timestamptz not null default now(),
  primary key (tanggal, sidik)
);

create or replace function public.web_catat_kunjungan(
  p_tanggal date,
  p_sidik text,
  p_jalur text,
  p_sumber text,
  p_hp boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_unik_baru boolean := false;
  v_sidik text := left(trim(coalesce(p_sidik, '')), 64);
  v_jalur text := left(trim(coalesce(p_jalur, '/')), 160);
  v_sumber text := left(trim(coalesce(p_sumber, 'Langsung')), 80);
begin
  if length(v_sidik) < 8 or left(v_jalur, 1) <> '/' then
    return jsonb_build_object('unik_baru', false);
  end if;

  insert into public.web_kunjungan_sidik (tanggal, sidik)
  values (p_tanggal, v_sidik)
  on conflict (tanggal, sidik) do nothing;

  v_unik_baru := found;

  insert into public.web_kunjungan_harian (
    tanggal, pengunjung_unik, tayangan, perangkat_hp, perangkat_desktop, diperbarui_pada
  )
  values (
    p_tanggal,
    case when v_unik_baru then 1 else 0 end,
    1,
    case when v_unik_baru and p_hp then 1 else 0 end,
    case when v_unik_baru and not p_hp then 1 else 0 end,
    now()
  )
  on conflict (tanggal) do update set
    pengunjung_unik = public.web_kunjungan_harian.pengunjung_unik + (case when v_unik_baru then 1 else 0 end),
    tayangan = public.web_kunjungan_harian.tayangan + 1,
    perangkat_hp = public.web_kunjungan_harian.perangkat_hp + (case when v_unik_baru and p_hp then 1 else 0 end),
    perangkat_desktop = public.web_kunjungan_harian.perangkat_desktop + (case when v_unik_baru and not p_hp then 1 else 0 end),
    diperbarui_pada = now();

  insert into public.web_kunjungan_detail (tanggal, jalur, sumber, tayangan)
  values (p_tanggal, v_jalur, v_sumber, 1)
  on conflict (tanggal, jalur, sumber) do update set
    tayangan = public.web_kunjungan_detail.tayangan + 1;

  return jsonb_build_object('unik_baru', v_unik_baru);
end;
$$;

create or replace function public.web_ringkasan_pengunjung_publik(p_tanggal date)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'hari_ini', coalesce((select pengunjung_unik from public.web_kunjungan_harian where tanggal = p_tanggal), 0),
    'total', coalesce((select sum(pengunjung_unik) from public.web_kunjungan_harian), 0),
    'total_tayangan', coalesce((select sum(tayangan) from public.web_kunjungan_harian), 0)
  );
$$;

grant execute on function public.web_catat_kunjungan(date, text, text, text, boolean) to anon, authenticated;
grant execute on function public.web_ringkasan_pengunjung_publik(date) to anon, authenticated;

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) DI SELURUH 12 TABEL
-- ============================================================================
alter table public.amanah_cabang enable row level security;
alter table public.pengaturan_web enable row level security;
alter table public.pengaturan_web_riwayat enable row level security;
alter table public.agenda enable row level security;
alter table public.artikel enable row level security;
alter table public.album_dokumentasi enable row level security;
alter table public.waqaf_halaman enable row level security;
alter table public.waqaf_riwayat enable row level security;
alter table public.qari_murottal enable row level security;
alter table public.web_kunjungan_harian enable row level security;
alter table public.web_kunjungan_detail enable row level security;
alter table public.web_kunjungan_sidik enable row level security;

-- 9.1 amanah_cabang (privat, hanya Amanah Cabang aktif)
drop policy if exists "amanah_baca_amanah_cabang" on public.amanah_cabang;
create policy "amanah_baca_amanah_cabang"
  on public.amanah_cabang for select
  to authenticated using (public.adalah_amanah_aktif());

drop policy if exists "amanah_tambah_amanah_cabang" on public.amanah_cabang;
create policy "amanah_tambah_amanah_cabang"
  on public.amanah_cabang for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_amanah_cabang" on public.amanah_cabang;
create policy "amanah_ubah_amanah_cabang"
  on public.amanah_cabang for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_amanah_cabang" on public.amanah_cabang;
create policy "amanah_hapus_amanah_cabang"
  on public.amanah_cabang for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.2 pengaturan_web (publik baca, Amanah Cabang tulis)
drop policy if exists "publik_baca_pengaturan_web" on public.pengaturan_web;
create policy "publik_baca_pengaturan_web"
  on public.pengaturan_web for select
  to anon, authenticated using (true);

drop policy if exists "amanah_tambah_pengaturan_web" on public.pengaturan_web;
create policy "amanah_tambah_pengaturan_web"
  on public.pengaturan_web for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_pengaturan_web" on public.pengaturan_web;
create policy "amanah_ubah_pengaturan_web"
  on public.pengaturan_web for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_pengaturan_web" on public.pengaturan_web;
create policy "amanah_hapus_pengaturan_web"
  on public.pengaturan_web for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.3 pengaturan_web_riwayat (privat, hanya Amanah Cabang aktif)
drop policy if exists "amanah_baca_riwayat_web" on public.pengaturan_web_riwayat;
create policy "amanah_baca_riwayat_web"
  on public.pengaturan_web_riwayat for select
  to authenticated using (public.adalah_amanah_aktif());

drop policy if exists "amanah_tambah_riwayat_web" on public.pengaturan_web_riwayat;
create policy "amanah_tambah_riwayat_web"
  on public.pengaturan_web_riwayat for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_riwayat_web" on public.pengaturan_web_riwayat;
create policy "amanah_hapus_riwayat_web"
  on public.pengaturan_web_riwayat for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.4 agenda (publik baca, Amanah Cabang tulis)
drop policy if exists "publik_baca_agenda" on public.agenda;
create policy "publik_baca_agenda"
  on public.agenda for select
  to anon, authenticated using (true);

drop policy if exists "amanah_tambah_agenda" on public.agenda;
create policy "amanah_tambah_agenda"
  on public.agenda for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_agenda" on public.agenda;
create policy "amanah_ubah_agenda"
  on public.agenda for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_agenda" on public.agenda;
create policy "amanah_hapus_agenda"
  on public.agenda for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.5 artikel (publik hanya status terbit, Amanah Cabang baca semua + tulis)
drop policy if exists "publik_baca_artikel_terbit" on public.artikel;
create policy "publik_baca_artikel_terbit"
  on public.artikel for select
  to anon using (status = 'terbit');

drop policy if exists "amanah_baca_semua_artikel" on public.artikel;
create policy "amanah_baca_semua_artikel"
  on public.artikel for select
  to authenticated using (status = 'terbit' or public.adalah_amanah_aktif());

drop policy if exists "amanah_tambah_artikel" on public.artikel;
create policy "amanah_tambah_artikel"
  on public.artikel for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_artikel" on public.artikel;
create policy "amanah_ubah_artikel"
  on public.artikel for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_artikel" on public.artikel;
create policy "amanah_hapus_artikel"
  on public.artikel for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.6 album_dokumentasi (publik baca, Amanah Cabang tulis)
drop policy if exists "publik_baca_album" on public.album_dokumentasi;
create policy "publik_baca_album"
  on public.album_dokumentasi for select
  to anon, authenticated using (true);

drop policy if exists "amanah_tambah_album" on public.album_dokumentasi;
create policy "amanah_tambah_album"
  on public.album_dokumentasi for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_album" on public.album_dokumentasi;
create policy "amanah_ubah_album"
  on public.album_dokumentasi for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_album" on public.album_dokumentasi;
create policy "amanah_hapus_album"
  on public.album_dokumentasi for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.7 waqaf_halaman (publik baca untuk aplikasi guru & sinkron Ammu, Amanah Cabang tulis)
drop policy if exists "publik_baca_waqaf_halaman" on public.waqaf_halaman;
create policy "publik_baca_waqaf_halaman"
  on public.waqaf_halaman for select
  to anon, authenticated using (true);

drop policy if exists "amanah_tambah_waqaf_halaman" on public.waqaf_halaman;
create policy "amanah_tambah_waqaf_halaman"
  on public.waqaf_halaman for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_waqaf_halaman" on public.waqaf_halaman;
create policy "amanah_ubah_waqaf_halaman"
  on public.waqaf_halaman for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_waqaf_halaman" on public.waqaf_halaman;
create policy "amanah_hapus_waqaf_halaman"
  on public.waqaf_halaman for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.8 waqaf_riwayat (privat, hanya Amanah Cabang aktif)
drop policy if exists "amanah_baca_waqaf_riwayat" on public.waqaf_riwayat;
create policy "amanah_baca_waqaf_riwayat"
  on public.waqaf_riwayat for select
  to authenticated using (public.adalah_amanah_aktif());

drop policy if exists "amanah_tambah_waqaf_riwayat" on public.waqaf_riwayat;
create policy "amanah_tambah_waqaf_riwayat"
  on public.waqaf_riwayat for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_waqaf_riwayat" on public.waqaf_riwayat;
create policy "amanah_ubah_waqaf_riwayat"
  on public.waqaf_riwayat for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_waqaf_riwayat" on public.waqaf_riwayat;
create policy "amanah_hapus_waqaf_riwayat"
  on public.waqaf_riwayat for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.9 qari_murottal (publik baca, Amanah Cabang tulis)
drop policy if exists "publik_baca_qari" on public.qari_murottal;
create policy "publik_baca_qari"
  on public.qari_murottal for select
  to anon, authenticated using (true);

drop policy if exists "amanah_tambah_qari" on public.qari_murottal;
create policy "amanah_tambah_qari"
  on public.qari_murottal for insert
  to authenticated with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_qari" on public.qari_murottal;
create policy "amanah_ubah_qari"
  on public.qari_murottal for update
  to authenticated using (public.adalah_amanah_aktif()) with check (public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_qari" on public.qari_murottal;
create policy "amanah_hapus_qari"
  on public.qari_murottal for delete
  to authenticated using (public.adalah_amanah_aktif());

-- 9.10 analitik pengunjung (rincian hanya untuk Amanah Cabang; sidik tetap tertutup total)
drop policy if exists "pengurus_baca_kunjungan_harian" on public.web_kunjungan_harian;
drop policy if exists "amanah_baca_kunjungan_harian" on public.web_kunjungan_harian;
create policy "amanah_baca_kunjungan_harian"
  on public.web_kunjungan_harian for select
  to authenticated using (public.adalah_amanah_aktif());

drop policy if exists "pengurus_baca_kunjungan_detail" on public.web_kunjungan_detail;
drop policy if exists "amanah_baca_kunjungan_detail" on public.web_kunjungan_detail;
create policy "amanah_baca_kunjungan_detail"
  on public.web_kunjungan_detail for select
  to authenticated using (public.adalah_amanah_aktif());

-- ============================================================================
-- 10. STORAGE BUCKET MEDIA PUBLIK (HERO, ARTIKEL, ALBUM, IDENTITAS)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media-qiraati',
  'media-qiraati',
  true,
  3145728,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

drop policy if exists "publik_baca_media_qiraati" on storage.objects;
create policy "publik_baca_media_qiraati"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'media-qiraati');

drop policy if exists "amanah_unggah_media_qiraati" on storage.objects;
create policy "amanah_unggah_media_qiraati"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media-qiraati' and public.adalah_amanah_aktif());

drop policy if exists "amanah_ubah_media_qiraati" on storage.objects;
create policy "amanah_ubah_media_qiraati"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media-qiraati' and public.adalah_amanah_aktif())
  with check (bucket_id = 'media-qiraati' and public.adalah_amanah_aktif());

drop policy if exists "amanah_hapus_media_qiraati" on storage.objects;
create policy "amanah_hapus_media_qiraati"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media-qiraati' and public.adalah_amanah_aktif());
