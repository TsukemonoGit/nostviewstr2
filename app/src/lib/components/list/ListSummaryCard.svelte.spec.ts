import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { registerLocale, setLocale } from '@konemono/svelte5-i18n';
import type { Event as NostrEvent } from 'nostr-tools';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import en from '#lib/i18n/locales/en.json';
import ListSummaryCard from './ListSummaryCard.svelte';

setupJaLocale();

function makeList(): NostrEvent {
	return {
		id: 'list-1',
		pubkey: 'a'.repeat(64),
		created_at: 0,
		kind: 30000,
		tags: [
			['d', 'mylist'],
			['title', 'My list'],
			['description', 'desc'],
			['image', 'https://example.com/a.png'],
			['word', 'alpha'],
			['word', 'beta'],
			['word', 'gamma']
		],
		content: '',
		sig: ''
	};
}

describe('ListSummaryCard.svelte', () => {
	it('メタ情報タグを除いたタグ数を表示する', async () => {
		await render(ListSummaryCard, { list: makeList() });

		const text = document.querySelector('article')?.textContent ?? '';
		expect(text).toContain('タグ3件');
		expect(text).not.toContain('タグ7件');
	});

	it('日時表示は選択中の言語に追従する', async () => {
		const list = { ...makeList(), created_at: 1700000000 };
		registerLocale('en', en);
		try {
			await render(ListSummaryCard, { list });
			await expect
				.poll(() => document.querySelector('article')?.textContent)
				.toContain(new Date(1700000000000).toLocaleString('ja'));

			await setLocale('en');
			await expect
				.poll(() => document.querySelector('article')?.textContent)
				.toContain(new Date(1700000000000).toLocaleString('en'));
		} finally {
			await setLocale('ja');
		}
	});
});
