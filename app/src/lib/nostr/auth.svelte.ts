// src/lib/nostr/auth.svelte.ts
// ログイン状態。nostr-loginの nlAuth イベントで検知する。
// 未ログインは pubkey が undefined
export const auth = $state<{ pubkey: string | undefined }>({ pubkey: undefined });

let initialized = false;

export async function initAuth() {
	if (initialized) return;
	initialized = true;

	document.addEventListener('nlAuth', (event) => {
		const detail = (event as CustomEvent<{ type: string; pubkey?: string }>).detail;
		auth.pubkey = detail.type === 'logout' ? undefined : detail.pubkey;
	});

	const { init } = await import('@konemono/nostr-login');
	await init({});
}
