// src/lib/nostr/relayUrls.ts
// リレーURLと接続状態の純粋関数。Svelteのリアクティブ状態を持たないので
// 状態側（relayStatus.svelte.ts）からもテストからもそのまま使える
import type { Event as NostrEvent } from 'nostr-tools';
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

// kind 10002のリレー一覧から、そのユーザーのイベントを読むためのwrite系リレーを取り出す。
// read専用と分かっているものは除き、markerなしはread/write両用として扱う
export function writeRelayUrlsFromRelayList(event: NostrEvent | undefined): string[] {
	if (!event) return [];
	const urls: string[] = [];
	for (const tag of event.tags) {
		if (tag[0] !== 'r' || !tag[1]) continue;
		if (tag[2] === 'read') continue;
		const url = cleanRelayUrl(tag[1]);
		if (!isValidRelayUrl(url) || urls.includes(url)) continue;
		urls.push(url);
	}
	return urls;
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
