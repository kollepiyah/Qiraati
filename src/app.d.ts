// Deklarasi tipe platform Cloudflare Workers untuk SvelteKit
declare global {
	namespace App {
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
