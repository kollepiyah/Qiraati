// Service worker resmi SvelteKit 3.7 agar aplikasi /app dan aset statis
// tetap terbuka saat ponsel tanpa internet, tanpa pernah mengganggu /admin maupun /api.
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

function harusLewati(pathname: string): boolean {
	// Panel Amanah Cabang (/admin), API (/api), dan payload data SvelteKit harus selalu langsung ke jaringan
	return (
		pathname === '/admin' ||
		pathname.startsWith('/admin/') ||
		pathname === '/api' ||
		pathname.startsWith('/api/') ||
		pathname.endsWith('/__data.json')
	);
}

sw.addEventListener('install', (event) => {
	const ev = event as ExtendableEv;
	ev.waitUntil(
		(async () => {
			const simpanan = await caches.open(NAMA_SIMPANAN);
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
	if (url.origin !== sw.location.origin) return;
	if (harusLewati(url.pathname)) return;

	ev.respondWith(
		(async () => {
			const simpanan = await caches.open(NAMA_SIMPANAN);

			// Berkas statis dan bundel hasil build versi aktif disajikan cepat dari simpanan lokal
			if (ASET_BAWAAN.includes(url.pathname)) {
				const ada = await simpanan.match(req);
				if (ada) return ada;
			}

			// Navigasi halaman: selalu utamakan jaringan agar tidak menayangkan HTML usang pasca-deploy
			try {
				const respons = await fetch(req);
				const ct = respons.headers.get('content-type') || '';
				const adalahChunk = url.pathname.startsWith('/_app/immutable/');
				// Hindari menyimpan halaman error atau HTML fallback sebagai berkas JS/CSS
				if (
					respons.status === 200 &&
					respons.type === 'basic' &&
					!(adalahChunk && ct.includes('text/html'))
				) {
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
