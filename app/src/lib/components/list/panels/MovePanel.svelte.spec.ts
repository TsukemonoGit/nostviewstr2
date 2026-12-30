import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import type { Event as NostrEvent } from 'nostr-tools';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import MovePanel from './MovePanel.svelte';

// リレーへ接続しないよう購読はモックする
vi.mock('#lib/nostr/rx-nostr.ts', () => ({
	subscribeForward: vi.fn(() => ({ req: {}, sub: { unsubscribe: vi.fn() } }))
}));

setupJaLocale();

const otherList: NostrEvent = {
	id: 'e'.repeat(64),
	pubkey: 'a'.repeat(64),
	created_at: 10,
	kind: 30000,
	tags: [
		['d', 'other'],
		['title', '別のリスト']
	],
	content: '',
	sig: ''
};

// テストのイベントは署名を持たないため、検証を通す差し替えを元に戻せるよう保持する
const originalVerifyEvent = eventStore.verifyEvent;

beforeEach(() => {
	eventStore.verifyEvent = () => true;
});

afterEach(() => {
	eventStore.remove(otherList);
	eventStore.verifyEvent = originalVerifyEvent;
	vi.restoreAllMocks();
});

function props(count: number, canMoveToSide = true) {
	return {
		side: 'public' as const,
		count,
		canMoveToSide,
		kind: 30000,
		pubkey: 'a'.repeat(64),
		identifier: 'mylist',
		returnTo: null,
		onclose: vi.fn(),
		onreorder: vi.fn(),
		onmovetoside: vi.fn(),
		onmovetolist: vi.fn().mockResolvedValue('moved')
	};
}

describe('MovePanel.svelte', () => {
	it('単体のときは従来の見出しと並べ替え文言を出す', async () => {
		const p = props(1);
		await render(MovePanel, p);

		await expect.element(page.getByRole('dialog', { name: '移動' })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: '同じリスト内で位置を変える' }))
			.toBeVisible();

		await page.getByRole('button', { name: '同じリスト内で位置を変える' }).click();
		expect(p.onreorder).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: 'プライベートへ移す' }).click();
		expect(p.onmovetoside).toHaveBeenCalledOnce();
	});

	it('複数のときは件数付きの見出しと一括並べ替え文言を出す', async () => {
		const p = props(3, false);
		await render(MovePanel, p);

		await expect.element(page.getByRole('dialog', { name: '3件を移動' })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: '選択した3件をまとめて並べ替える' }))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'プライベートへ移す' })).toBeDisabled();
		await expect
			.element(page.getByText('プライベートタグが未復号のため移動できません'))
			.toBeVisible();
	});

	it('同じ作者の別リストを移動先として表示し、選択すると移動を実行する', async () => {
		eventStore.add(otherList);
		const p = props(1);
		await render(MovePanel, p);

		await expect.element(page.getByRole('button', { name: '別のリスト' })).toBeVisible();
		await page.getByRole('button', { name: '別のリスト' }).click();

		await expect.poll(() => p.onmovetolist).toHaveBeenCalledWith(otherList);
	});

	it('復号失敗時は失敗理由と再試行ボタンを出す', async () => {
		const onretryprivate = vi.fn();
		await render(MovePanel, {
			...props(1, false),
			privateState: 'error' as const,
			privateError: 'signer failed',
			onretryprivate
		});

		await expect.element(page.getByText('プライベートタグを復号できませんでした')).toBeVisible();
		await expect.element(page.getByText('signer failed')).toBeVisible();

		await page.getByRole('button', { name: '再試行' }).click();
		expect(onretryprivate).toHaveBeenCalledOnce();
	});
});
