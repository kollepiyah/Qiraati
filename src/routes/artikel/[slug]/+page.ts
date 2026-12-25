import { bacaArtikelTerbit } from '#lib/supabase/bacaPublik';
import { situs } from '#lib/stores/situs.svelte';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => ({
	artikel:
		situs.artikel.find((a) => a.slug === params.slug && a.status === 'terbit') ??
		(await bacaArtikelTerbit(fetch, params.slug))
});
