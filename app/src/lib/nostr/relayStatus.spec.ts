import { describe, expect, it } from 'vitest';
import type { ConnectionState } from 'rx-nostr';
import { cleanRelayUrl, countErrorRelays, currentRelayUrls, overallRelayState } from './relayStatus.svelte.ts';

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

describe('overallRelayState', () => {
	it('最も多い状態', () => {
		const map = new Map<string, ConnectionState>([
			['wss://a.example', 'connected'],
			['wss://b.example', 'connected'],
			['wss://c.example', 'error']
		]);
		expect(
			overallRelayState(['wss://a.example', 'wss://b.example', 'wss://c.example'], map)
		).toBe('connected');
	});
});
