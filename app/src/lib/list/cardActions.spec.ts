import { afterEach, describe, expect, it, vi } from 'vitest';
import { nip19 } from 'nostr-tools';
import {
	copyNaddr,
	copyNevent,
	copyNpub,
	getOpenInUrl,
	openInClient,
	shareList,
	showRawJson
} from './cardActions.ts';

const PUBKEY = 'a'.repeat(64);
const EVENT_ID = 'b'.repeat(64);

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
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

	it('設定したURLテンプレートの{entity}へ変換結果を埋め込む', () => {
		expect(getOpenInUrl(['p', PUBKEY], 'https://example.com/u/{entity}?x=1')).toBe(
			`https://example.com/u/${nip19.npubEncode(PUBKEY)}?x=1`
		);
	});
});

describe('ブラウザ操作', () => {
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

	it('copyNeventはnevent形式でコピーする', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { clipboard: { writeText } });

		await copyNevent(EVENT_ID, ['wss://relay.example']);

		expect(writeText).toHaveBeenCalledWith(
			nip19.neventEncode({ id: EVENT_ID, relays: ['wss://relay.example'] })
		);
	});

	it('copyNaddrはnaddr形式でコピーする', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { clipboard: { writeText } });

		await copyNaddr(30000, PUBKEY, 'mylist');

		expect(writeText).toHaveBeenCalledWith(
			nip19.naddrEncode({ kind: 30000, pubkey: PUBKEY, identifier: 'mylist' })
		);
	});

	it('shareListは渡したURLを共有し、Web Shareが無ければコピーする', async () => {
		const url = 'https://example.com/list';
		vi.stubGlobal('document', { title: 'テスト' });
		const share = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { share });
		await expect(shareList(url)).resolves.toBe('shared');
		expect(share).toHaveBeenCalledWith({ title: 'テスト', url });

		const writeText = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { clipboard: { writeText } });
		await expect(shareList(url)).resolves.toBe('copied');
		expect(writeText).toHaveBeenCalledWith(url);
	});
});
