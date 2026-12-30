import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nip19, type Event as NostrEvent } from 'nostr-tools';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { ListDraft } from '#lib/list/draft.svelte.ts';
import ListHeader from './ListHeader.svelte';

setupJaLocale();

afterEach(() => {
	vi.unstubAllGlobals();
});

function makeList(content = ''): NostrEvent {
	return {
		id: 'list-1',
		pubkey: 'a'.repeat(64),
		created_at: 0,
		kind: 30000,
		tags: [
			['d', 'mylist'],
			['title', 'My list'],
			['word', 'alpha'],
			['word', 'beta']
		],
		content,
		sig: ''
	};
}

describe('ListHeader.svelte', () => {
	it('公開タブでは公開タグ数を表示する', async () => {
		const draft = new ListDraft(makeList());
		await render(ListHeader, { draft, tab: 'public', onedit: () => {} });

		await expect.element(page.getByText('タグ2件')).toBeVisible();
	});

	it('非公開タブで復号済み（空含む）なら非公開タグ数を表示する', async () => {
		const draft = new ListDraft(makeList());
		await render(ListHeader, { draft, tab: 'private', onedit: () => {} });

		await expect.element(page.getByText('タグ0件')).toBeVisible();
	});

	it('非公開タグが未復号なら？件と理由を出す', async () => {
		const draft = new ListDraft(makeList('encrypted'));
		await render(ListHeader, { draft, tab: 'private', onedit: () => {} });

		await expect.element(page.getByText('タグ？件')).toBeVisible();
		const count = document.querySelector('header [title]');
		expect(count?.getAttribute('title')).toBe('プライベートタグは未復号のため件数が分かりません');
	});

	it('ヘッダーメニューから編集・共有・naddrコピーを選べる', async () => {
		const onedit = vi.fn();
		const draft = new ListDraft(makeList());
		await render(ListHeader, { draft, tab: 'public', onedit });

		await page.getByRole('button', { name: 'リストメニュー' }).click();
		await expect.element(page.getByRole('menuitem', { name: '共有' })).toBeEnabled();
		await expect.element(page.getByRole('menuitem', { name: 'naddrをコピー' })).toBeEnabled();
		await page.getByRole('menuitem', { name: 'リスト情報を編集' }).click();
		expect(onedit).toHaveBeenCalledOnce();
	});

	it('共有メニューは現在のページではなく表示中のリストのURLを共有する', async () => {
		const share = vi.fn().mockResolvedValue(undefined);
		vi.stubGlobal('navigator', { share });
		const draft = new ListDraft(makeList());
		await render(ListHeader, { draft, tab: 'public', onedit: () => {} });

		await page.getByRole('button', { name: 'リストメニュー' }).click();
		await page.getByRole('menuitem', { name: '共有' }).click();

		await expect.poll(() => share).toHaveBeenCalledOnce();
		const { url } = share.mock.calls[0][0] as { url: string };
		expect(url).toContain(`/${nip19.npubEncode('a'.repeat(64))}/30000/mylist`);
	});
});
