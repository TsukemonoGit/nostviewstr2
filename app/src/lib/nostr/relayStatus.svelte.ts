// リレー接続状態と、閲覧用追加リレー（read専用・localStorage保存）。
// 10002由来のリレーとは別枠で持ち、合算してsetDefaultRelaysに渡す
import { SvelteMap } from 'svelte/reactivity';
import type { ConnectionState } from 'rx-nostr';

export const relayStateMap = new SvelteMap<string, ConnectionState>();

const STORAGE_KEY = 'nostviewstr2:viewerRelays';

export const baseRelayUrls = $state<{ urls: string[] }>({ urls: [] });

export const viewerRelays = $state<{ urls: string[] }>({ urls: load() });

function load(): string[] {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const parsed: unknown = raw ? JSON.parse(raw) : [];
		return Array.isArray(parsed) ? parsed.filter((u): u is string => typeof u === 'string') : [];
	} catch {
		return [];
	}
}

export function addViewerRelay(url: string): boolean {
	const normalized = url.trim();
	try {
		const u = new URL(normalized);
		if ((u.protocol !== 'wss:' && u.protocol !== 'ws:') || !u.hostname) return false;
	} catch {
		return false;
	}
	if (viewerRelays.urls.includes(normalized)) return false;
	viewerRelays.urls = [...viewerRelays.urls, normalized];
	save();
	return true;
}

export function removeViewerRelay(url: string) {
	viewerRelays.urls = viewerRelays.urls.filter((u) => u !== url);
	save();
}

function save() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(viewerRelays.urls));
	} catch {
		// 保存できなくてもその場では有効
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
	stateMap: Map<string, ConnectionState>
): number {
	return urls.filter((u) => {
		const state = stateMap.get(u);
		return state && ERROR_STATES.includes(state);
	}).length;
}

// 最も多い接続状態
export function overallRelayState(
	urls: string[],
	stateMap: Map<string, ConnectionState>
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
