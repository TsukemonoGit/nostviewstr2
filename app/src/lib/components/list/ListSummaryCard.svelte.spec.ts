import { beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { registerLocale, setLocale } from '@konemono/svelte5-i18n';
import ja from '#lib/i18n/locales/ja.json';
import type { Event as NostrEvent } from 'nostr-tools';
import ListSummaryCard from './ListSummaryCard.svelte';

beforeAll(async () => {
	registerLocale('ja', ja);
	await setLocale('ja');
});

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
