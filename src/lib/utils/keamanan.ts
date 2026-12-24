// Validasi tautan aman untuk seluruh URL yang disunting dari /admin.

const POLA_DATA_GAMBAR = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function urlAman(
	nilai: string | null | undefined,
	opsi: { izinkanRelatif?: boolean; izinkanKontak?: boolean; izinkanDataGambar?: boolean } = {}
): string {
	const bersih = String(nilai ?? '').trim();
	if (!bersih) return '';
	if (opsi.izinkanDataGambar && POLA_DATA_GAMBAR.test(bersih)) {
		return bersih;
	}
	if (opsi.izinkanRelatif && (bersih.startsWith('/') || bersih.startsWith('#')) && !bersih.startsWith('//')) {
		return bersih;
	}
	try {
		const u = new URL(bersih);
		if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
		if (opsi.izinkanKontak && (u.protocol === 'mailto:' || u.protocol === 'tel:')) return u.toString();
		return '';
	} catch {
		return '';
	}
}

export function buatLinkWa(nomor: string | null | undefined, pesan = ''): string {
	const digit = String(nomor ?? '').replace(/\D/g, '');
	if (digit.length < 9) return '';
	const internasional = digit.startsWith('0') ? `62${digit.slice(1)}` : digit;
	const query = pesan.trim() ? `?text=${encodeURIComponent(pesan.trim())}` : '';
	return `https://wa.me/${internasional}${query}`;
}
