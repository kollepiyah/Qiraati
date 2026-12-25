/** Warna bilah status di luar /app (sama dengan meta theme-color di app.html). */
const WARNA_BAWAAN = '#1a2332';

/**
 * Samakan warna bilah status HP dengan latar <body>.
 * Warnanya hanya ditulis di app.css (--latar-atas), jadi Android (theme-color) dan iOS 26
 * (yang mewarnai bilah status PWA dari latar <body>) tidak mungkin berbeda.
 */
export function samakanWarnaStatusBar(): void {
	if (typeof document === 'undefined') return;
	const meta = document.querySelector('meta[name="theme-color"]');
	if (!meta) return;
	const diApp = document.documentElement.dataset.appShell === '1';
	meta.setAttribute('content', diApp ? getComputedStyle(document.body).backgroundColor : WARNA_BAWAAN);
}
