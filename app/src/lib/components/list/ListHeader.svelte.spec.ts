import { beforeAll, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { registerLocale, setLocale } from '@konemono/svelte5-i18n';
import ja from '#lib/i18n/locales/ja.json';
import type { Event as NostrEvent } from 'nostr-tools';
import { ListDraft } from '#lib/list/draft.svelte.ts';
import ListHeader from './ListHeader.svelte';

beforeAll(async () => {
	registerLocale('ja', ja);
	await setLocale('ja');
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
});
