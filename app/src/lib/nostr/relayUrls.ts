// src/lib/nostr/relayUrls.ts
// リレーURLと接続状態の純粋関数。Svelteのリアクティブ状態を持たないので
// 状態側（relayStatus.svelte.ts）からもテストからもそのまま使える
import type { ConnectionState } from 'rx-nostr';

// ws/wss のホスト付きURLだけを受け付ける
export function isValidRelayUrl(url: string): boolean {
	try {
		const parsed = new URL(url);
		return (parsed.protocol === 'wss:' || parsed.protocol === 'ws:') && Boolean(parsed.hostname);
	} catch {
		return false;
	}
}

// 状態マップのキーは末尾スラッシュなし
export const cleanRelayUrl = (url: string) => url.replace(/\/$/, '');

// 今のリレー（10002由来＋閲覧用）。スラッシュ有無の重複は1つに
export function currentRelayUrls(baseUrls: string[], viewerUrls: string[]): string[] {
	return [...new Set([...baseUrls, ...viewerUrls].map(cleanRelayUrl))];
}

const ERROR_STATES: ConnectionState[] = ['error', 'rejected', 'terminated'];

export function countErrorRelays(
	urls: string[],
	stateMap: ReadonlyMap<string, ConnectionState>
): number {
	return urls.filter((u) => {
		const state = stateMap.get(u);
		return state && ERROR_STATES.includes(state);
	}).length;
}

// 最も多い接続状態
export function overallRelayState(
	urls: string[],
	stateMap: ReadonlyMap<string, ConnectionState>
): ConnectionState | undefined {
	const counts = new Map<ConnectionState, number>();
	for (const u of urls) {
		const state = stateMap.get(u);
		if (state) counts.set(state, (counts.get(state) ?? 0) + 1);
	}
	let overall: ConnectionState | undefined;
	let max = 0;
	for (const [state, count] of counts) {
		if (count > max) {
			max = count;
			overall = state;
		}
	}
	return overall;
}
