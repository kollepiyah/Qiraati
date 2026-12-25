import type { AlbumDokumentasi, ArtikelItem } from '#lib/data/konten';

// Deklarasi tipe platform Cloudflare Workers untuk SvelteKit
declare global {
	namespace App {
		// Diisi load halaman rincian, dibaca +layout.svelte untuk pratinjau tautan yang dibagikan
		interface PageData {
			artikel?: ArtikelItem | null;
			album?: AlbumDokumentasi | null;
		}
		interface Platform {
			env?: {
				ASSETS?: unknown;
				SUPABASE_URL?: string;
				SUPABASE_ANON_KEY?: string;
				[key: string]: unknown;
			};
			context?: {
				waitUntil(promise: Promise<unknown>): void;
			};
		}
	}
}

export {};
