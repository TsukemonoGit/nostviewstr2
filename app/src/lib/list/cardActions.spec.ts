import { afterEach, describe, expect, it, vi } from 'vitest';
import { nip19 } from 'nostr-tools';
import {
	copyNaddr,
	copyNpub,
	copyTagValue,
	getOpenInUrl,
	getTagCopyValue,
	openInClient,
	showRawJson
} from './cardActions.ts';

const PUBKEY = 'a'.repeat(64);
const EVENT_ID = 'b'.repeat(64);

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('getTagCopyValue', () => {
	it('タグ種別の次の値を返す', () => {
		expect(getTagCopyValue(['p', PUBKEY, 'wss://relay.example'])).toBe(PUBKEY);
	});

	it('値が無ければタグ種別を返す', () => {
		expect(getTagCopyValue(['word'])).toBe('word');
	});
});

describe('getOpenInUrl', () => {
	it('pタグをnpubのURLにする', () => {
		expect(getOpenInUrl(['p', PUBKEY])).toBe(`https://njump.me/${nip19.npubEncode(PUBKEY)}`);
	});

	it('eタグをneventのURLにする', () => {
		expect(getOpenInUrl(['e', EVENT_ID])).toBe(
			`https://njump.me/${nip19.neventEncode({ id: EVENT_ID })}`
		);
	});

	it('aタグをnaddrのURLにする', () => {
		const address = `30000:${PUBKEY}:mylist`;
		expect(getOpenInUrl(['a', address])).toBe(
			`https://njump.me/${nip19.naddrEncode({ kind: 30000, pubkey: PUBKEY, identifier: 'mylist' })}`
		);
	});

	it('対応していないタグや不正な値はnull', () => {
		expect(getOpenInUrl(['t', 'nostr'])).toBeNull();
		expect(getOpenInUrl(['p', 'not-a-pubkey'])).toBeNull();
		expect(getOpenInUrl(['a', 'broken'])).toBeNull();
		expect(getOpenInUrl(['p'])).toBeNull();
	});
});

describe('ブラウザ操作', () => {
	it('copyTagValueは主値をクリップボードへ書く', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { clipboard: { writeText } });

		await copyTagValue(['t', 'nostr']);

		expect(writeText).toHaveBeenCalledWith('nostr');
	});

	it('openInClientはnjumpを別タブで開く', () => {
		const open = vi.fn();
		vi.stubGlobal('window', { open });

		openInClient(['p', PUBKEY]);

		expect(open).toHaveBeenCalledWith(
			`https://njump.me/${nip19.npubEncode(PUBKEY)}`,
			'_blank',
			'noopener,noreferrer'
		);
	});

	it('showRawJsonはタグのJSONをHTMLにして開く', () => {
		const open = vi.fn();
		const createObjectURL = vi.fn().mockReturnValue('blob:raw');
		const revokeObjectURL = vi.fn();
		vi.stubGlobal('window', { open });
		vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
		vi.useFakeTimers();

		showRawJson(['t', '<script>']);

		expect(createObjectURL).toHaveBeenCalledOnce();
		const blob = createObjectURL.mock.calls[0][0] as Blob;
		expect(blob.type).toBe('text/html');
		expect(open).toHaveBeenCalledWith('blob:raw', '_blank', 'noopener,noreferrer');
		vi.advanceTimersByTime(60_000);
		expect(revokeObjectURL).toHaveBeenCalledWith('blob:raw');
		vi.useRealTimers();
	});

	it('copyNpubはnpub形式でコピーする', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { clipboard: { writeText } });

		await copyNpub(PUBKEY);

		expect(writeText).toHaveBeenCalledWith(nip19.npubEncode(PUBKEY));
	});

	it('copyNaddrはnaddr形式でコピーする', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { clipboard: { writeText } });

		await copyNaddr(30000, PUBKEY, 'mylist');

		expect(writeText).toHaveBeenCalledWith(
			nip19.naddrEncode({ kind: 30000, pubkey: PUBKEY, identifier: 'mylist' })
		);
	});
});
