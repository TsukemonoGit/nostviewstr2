// src/lib/nostr/auth.svelte.ts
export const auth = $state<{ pubkey: string | undefined }>({ pubkey: undefined });

let initialized = false;

// バナーもモーダルも出さず、保存済みセッションの復元だけする
export async function initAuth() {
	if (initialized) return;
	initialized = true;
	const { init } = await import('@konemono/nostr-login');
	await init({

	});
}
