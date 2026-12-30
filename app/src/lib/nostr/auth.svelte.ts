// src/lib/nostr/auth.svelte.ts
// ログイン状態。nostr-loginの nlAuth イベントで検知する。
// 未ログインは pubkey が undefined
export const auth = $state<{ pubkey: string | undefined }>({ pubkey: undefined });

// init は一度だけ実行し、呼び出し側が完了を待てるよう promise を共有する
let initPromise: Promise<void> | null = null;
// ログインUIの二重起動を防ぐため、進行中のログイン要求を共有する
let loginPromise: Promise<string | null> | null = null;

export function initAuth(): Promise<void> {
	if (!initPromise) {
		initPromise = (async () => {
			document.addEventListener('nlAuth', (event) => {
				const detail = (event as CustomEvent<{ type: string; pubkey?: string }>).detail;
				// ログアウト・アカウント切り替えのどちらもここで auth.pubkey に反映される
				auth.pubkey = detail.type === 'logout' ? undefined : detail.pubkey;
			});

			const { init } = await import('@konemono/nostr-login');
			await init({});
		})();
	}
	return initPromise;
}

// 未ログインなら nostr-login のログインUIを開いて pubkey を取得する。
// ログイン済みなら即座にその pubkey を返す。
// 取得できなかった場合（ユーザーがキャンセルした・署名機能がない等）は null
export function requestLogin(): Promise<string | null> {
	if (auth.pubkey) return Promise.resolve(auth.pubkey);
	if (!loginPromise) {
		loginPromise = (async () => {
			try {
				// init 完了前は window.nostr が生えていないため、必ず完了を待つ
				await initAuth();
				const nostr = typeof window === 'undefined' ? undefined : window.nostr;
				if (!nostr) return null;
				// nostr-login の getPublicKey は未ログイン時にログインUIを開く。
				// ユーザーがキャンセルすると reject される
				const pubkey = await nostr.getPublicKey();
				if (!pubkey) return null;
				// nlAuth イベントより先に返る場合もあるので、ここでも反映しておく
				if (!auth.pubkey) auth.pubkey = pubkey;
				return pubkey;
			} catch {
				return null;
			} finally {
				loginPromise = null;
			}
		})();
	}
	return loginPromise;
}
