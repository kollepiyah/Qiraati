-- Salinan dua artikel panduan yang selama ini hanya tersimpan di kode (konten.ts).
-- Situs kini membaca artikel dari database saja, jadi keduanya dipindah supaya tetap tampil
-- dan bisa disunting Amanah. Idempoten: baris yang sudah ada tidak ditimpa.

insert into public.artikel (
  id,
  slug,
  judul,
  kategori,
  tanggal,
  waktu_baca,
  ringkasan,
  isi,
  penulis,
  unggulan,
  ringkas_daftar,
  tautan_terkait,
  status,
  diperbarui_pada
)
values
(
  $id1$art-2$id1$,
  $slug1$mengenal-lima-pilar-qiraati-dan-kaderisasi-lpd$slug1$,
  $judul1$Mengenal Lima Pilar Program Qiraati dan Peran LPD bagi Calon Guru$judul1$,
  $kat1$Panduan$kat1$,
  $tgl1$2026-12-14$tgl1$::date,
  $wb1$4 menit baca$wb1$,
  $ring1$Gambaran ringkas alur berjenjang TPQ Pagi, Pra PTPT, PTPT pola lajo, PPPH, dan PKBM beserta jalur kaderisasi guru bersyahadah lewat LPD.$ring1$,
  $isi1$["Menuju visi hafal Al-Qur'an di usia dini (di bawah 9 tahun), pendidikan Qiraati disusun dalam lima pilar yang saling terhubung: TPQ Pagi, Pra PTPT, PTPT, PPPH, dan PKBM. Setiap pilar memiliki tujuan jelas agar santri bertumbuh sesuai kesiapan bacaan dan usianya.","TPQ Pagi (bersama TPQ Sore/Reguler) menjadi fondasi bacaan tartil memakai buku Qiraati 5 Jilid, Ghorib, dan Tajwid hingga lulus Imtas. Lulusannya melangkah ke Pra PTPT untuk membiasakan tadarrus bin-nazhar bertahap dari setengah juz hingga 3 juz sekali duduk sebelum memasuki PTPT (Pasca TPQ Program Tahfizh) pola lajo, yakni menghafal 30 juz bil-ghaib pulang-pergi tanpa harus mondok.","Selepas PTPT, santri dapat melanjutkan pendalaman hadits di PPPH (Pasca PTPT Program Hadits). Sementara itu, PKBM hadir sebagai pendidikan umum pendamping agar santri tetap memperoleh ijazah formal resmi tanpa memecah fokus pada Al-Qur'an.","Seluruh pilar ini ditopang oleh LPD (Lembaga Pembinaan Dewasa). Setiap guru yang mengajar wajib menempuh pembinaan di LPD, lulus Pra Tashih di Koordinator Kecamatan dan Tashih di Koordinator Cabang, serta memegang Syahadah Qiraati agar mutu bacaan yang diwariskan kepada santri selalu terjaga."]$isi1$::jsonb,
  $pen1$Amanah Cabang Qiraati Sidoarjo$pen1$,
  false,
  $daftar1$["Lima pilar: TPQ Pagi, Pra PTPT, PTPT pola lajo, PPPH, dan PKBM.","Standar evaluasi santri berjalan bertahap dari kenaikan halaman, Imtas, hingga imtihan terbuka.","Seluruh guru Qiraati dibina melalui LPD dan wajib bersyahadah sebelum mengajar."]$daftar1$::jsonb,
  $taut1${"teks":"Baca profil lengkap Cabang Sidoarjo","href":"/profil"}$taut1$::jsonb,
  'terbit',
  now()
),
(
  $id2$art-3$id2$,
  $slug2$panduan-aplikasi-guru-dan-kalender-cabang$slug2$,
  $judul2$Panduan Memasang Aplikasi iQiraati dan Menyimpan Jadwal ke Ponsel$judul2$,
  $kat2$Panduan$kat2$,
  $tgl2$2026-12-08$tgl2$::date,
  $wb2$3 menit baca$wb2$,
  $ring2$Cara singkat memasang aplikasi iQiraati di ponsel Android atau iPhone tanpa akun serta membagikan jadwal MMQ, Imtas, dan khataman ke grup lembaga.$ring2$,
  $isi2$["Agar mudah dijangkau saat mengajar maupun menghadiri MMQ, Al-Qur'an Waqaf Ibtida' 15 baris 604 halaman dan kalender Hijriah lengkap tersedia di aplikasi iQiraati Cabang Sidoarjo tanpa perlu mendaftar akun atau memasukkan kata sandi.","Untuk memasangnya di ponsel Android, ketuk tombol Buka Aplikasi di bagian bawah beranda atau kaki situs saat memakai Chrome lalu pilih Pasang ke layar utama. Di iPhone, buka situs ini lewat Safari, ketuk Bagikan, lalu pilih Tambahkan ke Layar Utama.","Untuk membagikan jadwal MMQ, Tashih, Imtas, atau khataman Korcam ke grup WhatsApp lembaga, buka menu Kalender, ketuk Rincian pada kegiatan yang dimaksud, lalu pilih Salin rincian atau Simpan ke kalender HP agar pengingat muncul otomatis."]$isi2$::jsonb,
  $pen2$Amanah Cabang Qiraati Sidoarjo$pen2$,
  false,
  $daftar2$["Di Android: buka di Chrome, ketuk Buka Aplikasi, lalu pilih Pasang ke layar utama.","Di iPhone: buka di Safari, ketuk Bagikan, lalu pilih Tambahkan ke Layar Utama.","Gunakan tombol Rincian di halaman Kalender untuk menyalin jadwal ke WhatsApp atau menyimpannya ke ponsel."]$daftar2$::jsonb,
  $taut2${"teks":"Buka halaman kalender kegiatan","href":"/kalender"}$taut2$::jsonb,
  'terbit',
  now()
)
on conflict do nothing;
