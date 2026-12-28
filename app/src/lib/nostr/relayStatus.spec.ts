import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConnectionState } from 'rx-nostr';
import {
	cleanRelayUrl,
	countErrorRelays,
	currentRelayUrls,
	isValidRelayUrl,
	overallRelayState
} from './relayUrls.ts';
import { addViewerRelay, removeViewerRelay, viewerRelays } from './relayStatus.svelte.ts';

describe('isValidRelayUrl', () => {
	it('ws / wss のホスト付きURLだけ許可する', () => {
		expect(isValidRelayUrl('wss://relay.example')).toBe(true);
		expect(isValidRelayUrl('ws://relay.example/path')).toBe(true);
		expect(isValidRelayUrl('https://relay.example')).toBe(false);
		expect(isValidRelayUrl('wss://')).toBe(false);
		expect(isValidRelayUrl('not a url')).toBe(false);
	});
});

describe('cleanRelayUrl', () => {
	it('末尾スラッシュを除く', () => {
		expect(cleanRelayUrl('wss://relay.example/')).toBe('wss://relay.example');
		expect(cleanRelayUrl('wss://relay.example')).toBe('wss://relay.example');
	});
});

describe('currentRelayUrls', () => {
	it('スラッシュ有無の同じリレーは1つに', () => {
		expect(currentRelayUrls(['wss://a.example/'], ['wss://a.example'])).toEqual([
			'wss://a.example'
		]);
	});
});

describe('countErrorRelays', () => {
	it('今のリレーだけ数える', () => {
		const map = new Map<string, ConnectionState>([
			['wss://a.example', 'connected'],
			['wss://old.example', 'error']
		]);
		expect(countErrorRelays(['wss://a.example'], map)).toBe(0);
	});
});

describe('viewerRelays', () => {
	let storage: Map<string, string>;

	beforeEach(() => {
		storage = new Map();
		vi.stubGlobal('localStorage', {
			getItem: (key: string) => storage.get(key) ?? null,
			setItem: (key: string, value: string) => void storage.set(key, value)
		});
		viewerRelays.urls = [];
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('有効な ws/wss URL だけ追加し、重複・不正値は拒否する', () => {
		expect(addViewerRelay('  wss://relay.example  ')).toBe(true);
		expect(addViewerRelay('wss://relay.example')).toBe(false);
		expect(addViewerRelay('https://relay.example')).toBe(false);
		expect(addViewerRelay('wss://')).toBe(false);

		expect(viewerRelays.urls).toEqual(['wss://relay.example']);
		expect(JSON.parse(storage.get('nostviewstr2:viewerRelays') ?? '[]')).toEqual([
			'wss://relay.example'
		]);
	});

	it('削除すると状態と保存内容から消える', () => {
		addViewerRelay('wss://relay.example');
		removeViewerRelay('wss://relay.example');

		expect(viewerRelays.urls).toEqual([]);
		expect(JSON.parse(storage.get('nostviewstr2:viewerRelays') ?? '[]')).toEqual([]);
	});
});

describe('overallRelayState', () => {
	it('最も多い状態', () => {
		const map = new Map<string, ConnectionState>([
			['wss://a.example', 'connected'],
			['wss://b.example', 'connected'],
			['wss://c.example', 'error']
		]);
		expect(overallRelayState(['wss://a.example', 'wss://b.example', 'wss://c.example'], map)).toBe(
			'connected'
		);
	});
});
