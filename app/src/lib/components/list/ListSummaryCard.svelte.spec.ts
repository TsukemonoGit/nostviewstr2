import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Event as NostrEvent } from 'nostr-tools';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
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
});
