-- Referensi skema analitik pengunjung Qiraati Cabang Sidoarjo (qiraatisidoarjo.com).
-- Menyamai pola aman almanshur.id: tanpa data pribadi/IP mentah (hanya sidik SHA-256 harian),
-- anti-bot di endpoint API, 1 pengunjung unik per hari WIB, dan RLS ketat.
-- JANGAN dijalankan otomatis: disiapkan untuk saat Boss membuat proyek Supabase Qiraati.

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

alter table public.web_kunjungan_harian enable row level security;
alter table public.web_kunjungan_detail enable row level security;
alter table public.web_kunjungan_sidik enable row level security;

-- Hanya pengguna terautentikasi (pengurus cabang) yang boleh membaca rincian penuh dari panel admin.
create policy "pengurus_baca_kunjungan_harian"
  on public.web_kunjungan_harian for select
  to authenticated using (true);

create policy "pengurus_baca_kunjungan_detail"
  on public.web_kunjungan_detail for select
  to authenticated using (true);

-- RPC pencatatan kunjungan (dipanggil dari server /api/kunjungan memakai service role).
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
begin
  insert into public.web_kunjungan_sidik (tanggal, sidik)
  values (p_tanggal, p_sidik)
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
  values (p_tanggal, p_jalur, p_sumber, 1)
  on conflict (tanggal, jalur, sumber) do update set
    tayangan = public.web_kunjungan_detail.tayangan + 1;

  return jsonb_build_object('unik_baru', v_unik_baru);
end;
$$;

-- RPC angka ringkas publik untuk lencana di footer.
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
