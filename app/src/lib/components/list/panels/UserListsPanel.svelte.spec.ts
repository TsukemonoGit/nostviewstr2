import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Event as NostrEvent } from 'nostr-tools';
import { nip19 } from 'nostr-tools';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
import UserListsPanel from './UserListsPanel.svelte';

vi.mock('#lib/nostr/rx-nostr.ts', () => ({
	subscribeForward: vi.fn(() => ({ req: {}, sub: { unsubscribe: vi.fn() } }))
}));

setupJaLocale();

const PUBKEY = 'c'.repeat(64);

function makeList(id: string, identifier: string, title: string, createdAt: number): NostrEvent {
	return {
		id: id.repeat(64).slice(0, 64),
		pubkey: PUBKEY,
		created_at: createdAt,
		kind: 30000,
		tags: [
			['d', identifier],
			['title', title],
			['word', 'alpha']
		],
		content: '',
		sig: ''
	};
}

// テストのイベントは署名を持たないため、検証を通す差し替えを元に戻せるよう保持する
const originalVerifyEvent = eventStore.verifyEvent;

beforeEach(() => {
	eventStore.verifyEvent = () => true;
	vi.mocked(subscribeForward).mockClear();
});

afterEach(() => {
	eventStore.verifyEvent = originalVerifyEvent;
	for (const event of [
		makeList('1', 'mylist', '古いタイトル', 1),
		makeList('2', 'mylist', '新しいタイトル', 2),
		makeList('3', 'other', '別のリスト', 3)
	]) {
		eventStore.remove(event);
	}
});

describe('UserListsPanel.svelte', () => {
	it('対象ユーザーのリストを最新版のみidentifier順に表示する', async () => {
		eventStore.add(makeList('1', 'mylist', '古いタイトル', 1));
		eventStore.add(makeList('2', 'mylist', '新しいタイトル', 2));
		eventStore.add(makeList('3', 'other', '別のリスト', 3));

		await render(UserListsPanel, {
			pubkey: PUBKEY,
			kind: 30000,
			onclose: vi.fn()
		});

		await expect.element(page.getByRole('dialog', { name: 'この人のリスト' })).toBeVisible();
		await expect.element(page.getByText('新しいタイトル')).toBeVisible();
		expect(document.body.textContent).not.toContain('古いタイトル');
		await expect.element(page.getByText('別のリスト')).toBeVisible();
		const link = page.getByRole('link', { name: '新しいタイトル' });
		expect(link.element().getAttribute('href')).toContain(nip19.npubEncode(PUBKEY));
		expect(link.element().getAttribute('href')).toContain('mylist');
	});

	it('リストが無ければ空である旨を表示する', async () => {
		await render(UserListsPanel, {
			pubkey: 'd'.repeat(64),
			kind: 30000,
			onclose: vi.fn()
		});

		await expect.element(page.getByText('リストがありません')).toBeVisible();
	});

	it('引き継いだkindのリストだけを表示する', async () => {
		const otherKind: NostrEvent = {
			...makeList('4', 'otherkind', '別kindのリスト', 4),
			kind: 30001
		};
		eventStore.add(otherKind);
		eventStore.add(makeList('3', 'other', '別のリスト', 3));

		await render(UserListsPanel, {
			pubkey: PUBKEY,
			kind: 30001,
			onclose: vi.fn()
		});

		await expect.element(page.getByText('別kindのリスト')).toBeVisible();
		expect(document.body.textContent).not.toContain('別のリスト');
		eventStore.remove(otherKind);
	});

	it('identifierの無いリストはkindページへリンクする', async () => {
		const replaceable: NostrEvent = {
			id: '5'.repeat(64),
			pubkey: PUBKEY,
			created_at: 5,
			kind: 10003,
			tags: [['title', '置換リスト']],
			content: '',
			sig: ''
		};
		eventStore.add(replaceable);

		await render(UserListsPanel, {
			pubkey: PUBKEY,
			kind: 10003,
			onclose: vi.fn()
		});

		const link = page.getByRole('link', { name: '置換リスト' });
		await expect.element(link).toBeVisible();
		const href = link.element().getAttribute('href') ?? '';
		expect(href).toContain(nip19.npubEncode(PUBKEY));
		expect(href).toContain('10003');
		eventStore.remove(replaceable);
	});

	it('対象ユーザーのwriteリレーへ購読する', async () => {
		const relayList: NostrEvent = {
			id: '6'.repeat(64),
			pubkey: PUBKEY,
			created_at: 6,
			kind: 10002,
			tags: [
				['r', 'wss://write.example'],
				['r', 'wss://read.example', 'read']
			],
			content: '',
			sig: ''
		};
		eventStore.add(relayList);

		await render(UserListsPanel, {
			pubkey: PUBKEY,
			kind: 30000,
			onclose: vi.fn()
		});

		await vi.waitFor(() => {
			expect(subscribeForward).toHaveBeenCalledWith(
				[expect.objectContaining({ authors: [PUBKEY], kinds: [30000] })],
				['wss://write.example']
			);
		});
		eventStore.remove(relayList);
	});
});
