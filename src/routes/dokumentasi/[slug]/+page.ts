import { bacaAlbumTerbit } from '#lib/supabase/bacaPublik';
import { situs } from '#lib/stores/situs.svelte';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, fetch }) => ({
	album:
		situs.album.find((a) => a.slug === params.slug) ?? (await bacaAlbumTerbit(fetch, params.slug))
});
