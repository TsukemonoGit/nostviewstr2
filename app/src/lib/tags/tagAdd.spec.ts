import { describe, expect, it } from 'vitest';
import { nip19 } from 'nostr-tools';
import {
	isDuplicateTag,
	normalizeAddress,
	normalizeEventId,
	normalizePubkey,
	normalizeRelayUrl,
	parseTagInput
} from './tagAdd.ts';

const PUBKEY = 'a'.repeat(64);
const EVENT_ID = 'b'.repeat(64);

describe('tagAdd', () => {
	it('npub / nprofile / 16進pubkeyを16進pubkeyへ揃える', () => {
		expect(normalizePubkey(nip19.npubEncode(PUBKEY))).toBe(PUBKEY);
		expect(
			normalizePubkey(nip19.nprofileEncode({ pubkey: PUBKEY, relays: ['wss://relay.example'] }))
		).toBe(PUBKEY);
		expect(normalizePubkey(`nostr:${PUBKEY.toUpperCase()}`)).toBe(PUBKEY);
		expect(normalizePubkey('invalid')).toBeNull();
	});

	it('note / nevent / 16進イベントIDを16進IDへ揃える', () => {
		expect(normalizeEventId(nip19.noteEncode(EVENT_ID))).toBe(EVENT_ID);
		expect(
			normalizeEventId(nip19.neventEncode({ id: EVENT_ID, relays: ['wss://relay.example'] }))
		).toBe(EVENT_ID);
		expect(normalizeEventId(`nostr:${EVENT_ID}`)).toBe(EVENT_ID);
		expect(normalizeEventId('invalid')).toBeNull();
	});

	it('naddrとkind:pubkey:identifierをkind:pubkey:identifierへ揃える', () => {
		const naddr = nip19.naddrEncode({ kind: 30023, pubkey: PUBKEY, identifier: 'my-post' });
		expect(normalizeAddress(naddr)).toBe(`30023:${PUBKEY}:my-post`);
		expect(normalizeAddress(`nostr:${naddr}`)).toBe(`30023:${PUBKEY}:my-post`);
		// pubkeyにnpubを渡しても16進へ揃える
		expect(normalizeAddress(`30000:${nip19.npubEncode(PUBKEY)}:list`)).toBe(`30000:${PUBKEY}:list`);
		// identifierの中にコロンが含まれても壊さない
		expect(normalizeAddress(`30000:${PUBKEY}:a:b`)).toBe(`30000:${PUBKEY}:a:b`);
		expect(normalizeAddress(`30000:${PUBKEY}:`)).toBeNull();
		expect(normalizeAddress(`x:${PUBKEY}:id`)).toBeNull();
		expect(normalizeAddress('invalid')).toBeNull();
	});

	it('リレーURLはws/wssだけを通し、正規化する', () => {
		expect(normalizeRelayUrl('wss://relay.example')).toBe('wss://relay.example/');
		expect(normalizeRelayUrl('https://relay.example')).toBeNull();
		expect(normalizeRelayUrl('')).toBeNull();
		expect(normalizeRelayUrl('not a url')).toBeNull();
	});

	it('pタグはnpubを16進へ直し、任意のrelay hintとpetnameを残す', () => {
		expect(parseTagInput('p', [nip19.npubEncode(PUBKEY)])).toEqual({ tag: ['p', PUBKEY] });
		expect(parseTagInput('p', [nip19.npubEncode(PUBKEY), 'wss://relay.example'])).toEqual({
			tag: ['p', PUBKEY, 'wss://relay.example']
		});
		// petnameだけ指定してもrelay hintの位置を空文字で埋める
		expect(parseTagInput('p', [PUBKEY, '', 'alice'])).toEqual({
			tag: ['p', PUBKEY, '', 'alice']
		});
		expect(parseTagInput('p', [''])).toEqual({ error: 'required' });
		expect(parseTagInput('p', ['broken'])).toEqual({ error: 'invalidPubkey' });
	});

	it('eタグはnote / neventを16進IDへ直す', () => {
		expect(parseTagInput('e', [nip19.noteEncode(EVENT_ID)])).toEqual({ tag: ['e', EVENT_ID] });
		expect(parseTagInput('e', [EVENT_ID, 'wss://relay.example'])).toEqual({
			tag: ['e', EVENT_ID, 'wss://relay.example']
		});
		expect(parseTagInput('e', ['broken'])).toEqual({ error: 'invalidEventId' });
	});

	it('aタグはnaddrをaddressへ直す', () => {
		const naddr = nip19.naddrEncode({ kind: 30023, pubkey: PUBKEY, identifier: 'my-post' });
		expect(parseTagInput('a', [naddr])).toEqual({ tag: ['a', `30023:${PUBKEY}:my-post`] });
		expect(parseTagInput('a', [`30023:${PUBKEY}:my-post`, 'wss://relay.example'])).toEqual({
			tag: ['a', `30023:${PUBKEY}:my-post`, 'wss://relay.example']
		});
		expect(parseTagInput('a', [PUBKEY])).toEqual({ error: 'invalidAddress' });
	});

	it('tタグは先頭の#を取り除く', () => {
		expect(parseTagInput('t', ['#nostr'])).toEqual({ tag: ['t', 'nostr'] });
		expect(parseTagInput('t', ['nostr'])).toEqual({ tag: ['t', 'nostr'] });
		expect(parseTagInput('t', ['#'])).toEqual({ error: 'required' });
	});

	it('word / relay / rタグを検証して組み立てる', () => {
		expect(parseTagInput('word', ['テスト'])).toEqual({ tag: ['word', 'テスト'] });
		expect(parseTagInput('word', ['   '])).toEqual({ error: 'required' });
		expect(parseTagInput('relay', ['wss://relay.example'])).toEqual({
			tag: ['relay', 'wss://relay.example/']
		});
		expect(parseTagInput('relay', ['https://relay.example'])).toEqual({
			error: 'invalidRelayUrl'
		});
		expect(parseTagInput('r', ['https://example.com'])).toEqual({
			tag: ['r', 'https://example.com']
		});
		expect(parseTagInput('r', ['https://example.com', 'read'])).toEqual({
			tag: ['r', 'https://example.com', 'read']
		});
		expect(parseTagInput('r', ['https://example.com', 'both'])).toEqual({
			error: 'invalidReadWrite'
		});
	});

	it('group / emoji / serverタグを検証して組み立てる', () => {
		expect(parseTagInput('group', ['group-id', 'wss://relay.example', 'グループ名'])).toEqual({
			tag: ['group', 'group-id', 'wss://relay.example/', 'グループ名']
		});
		expect(parseTagInput('group', ['group-id', ''])).toEqual({ error: 'required' });
		expect(parseTagInput('emoji', ['blobcat', 'https://emoji.example/a.png'])).toEqual({
			tag: ['emoji', 'blobcat', 'https://emoji.example/a.png']
		});
		expect(parseTagInput('emoji', ['bad name', 'https://emoji.example/a.png'])).toEqual({
			error: 'invalidEmojiName'
		});
		expect(parseTagInput('emoji', ['blobcat', 'not-a-url'])).toEqual({
			error: 'invalidEmojiUrl'
		});
		expect(parseTagInput('server', ['https://blossom.example'])).toEqual({
			tag: ['server', 'https://blossom.example']
		});
		expect(parseTagInput('server', ['wss://blossom.example'])).toEqual({
			error: 'invalidServerUrl'
		});
	});

	it('先頭2要素が同じタグを重複とみなす', () => {
		const tags = [
			['p', PUBKEY],
			['word', 'alpha']
		];
		expect(isDuplicateTag(tags, ['p', PUBKEY, 'wss://relay.example'])).toBe(true);
		expect(isDuplicateTag(tags, ['word', 'alpha'])).toBe(true);
		expect(isDuplicateTag(tags, ['word', 'beta'])).toBe(false);
		expect(isDuplicateTag(tags, ['e', PUBKEY])).toBe(false);
	});
});
