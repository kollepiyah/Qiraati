// Service worker resmi SvelteKit 3.7 agar berkas aplikasi guru dan aset statis
// tetap terbuka saat ponsel tidak terhubung ke internet.
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';

const sw = globalThis as unknown as {
	addEventListener: (type: string, listener: (event: unknown) => void) => void;
	skipWaiting: () => Promise<void>;
	clients: { claim: () => Promise<void> };
	location: Location;
};

interface ExtendableEv {
	waitUntil: (promise: Promise<unknown>) => void;
}

interface FetchEv extends ExtendableEv {
	request: Request;
	respondWith: (response: Promise<Response> | Response) => void;
}

const NAMA_SIMPANAN = `qiraati-app-${version}`;
const ASET_BAWAAN: string[] = [
	...immutable.map((item) => item.path),
	...assets.map((item) => item.path),
	...prerendered.map((item) => item.path)
];

sw.addEventListener('install', (event) => {
	const ev = event as ExtendableEv;
	ev.waitUntil(
		(async () => {
			const simpanan = await caches.open(NAMA_SIMPANAN);
			// Simpan berkas inti aplikasi satu per satu agar satu berkas gagal tidak membatalkan semuanya
			await Promise.allSettled(ASET_BAWAAN.map((path) => simpanan.add(path)));
			await sw.skipWaiting();
		})()
	);
});

sw.addEventListener('activate', (event) => {
	const ev = event as ExtendableEv;
	ev.waitUntil(
		(async () => {
			const daftarKunci = await caches.keys();
			await Promise.all(
				daftarKunci
					.filter((k) => k.startsWith('qiraati-app-') && k !== NAMA_SIMPANAN)
					.map((k) => caches.delete(k))
			);
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('fetch', (event) => {
	const ev = event as FetchEv;
	const req = ev.request;
	if (req.method !== 'GET') return;

	const url = new URL(req.url);
	// Hanya kelola permintaan dari alamat situs yang sama; gambar mushaf & audio dikelola layanan Al-Qur'an
	if (url.origin !== sw.location.origin) return;

	ev.respondWith(
		(async () => {
			const simpanan = await caches.open(NAMA_SIMPANAN);

			// Berkas statis dan bundel hasil build disajikan cepat dari simpanan lokal
			if (ASET_BAWAAN.includes(url.pathname)) {
				const ada = await simpanan.match(req);
				if (ada) return ada;
			}

			// Navigasi halaman: utamakan jaringan agar pembaruan cabang cepat tampil, jatuh ke salinan saat tanpa internet
			try {
				const respons = await fetch(req);
				if (respons.ok && respons.type === 'basic') {
					simpanan.put(req, respons.clone()).catch(() => {});
				}
				return respons;
			} catch {
				const salinan = await simpanan.match(req);
				if (salinan) return salinan;

				if (req.mode === 'navigate') {
					const cadanganApp = await simpanan.match('/app');
					if (cadanganApp) return cadanganApp;
					const cadanganRoot = await simpanan.match('/');
					if (cadanganRoot) return cadanganRoot;
				}
				return new Response('Halaman belum tersimpan untuk dibuka tanpa internet.', {
					status: 503,
					headers: { 'Content-Type': 'text/plain; charset=utf-8' }
				});
			}
		})()
	);
});
