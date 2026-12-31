import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Nip11Registry } from 'rx-nostr';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import TagCard from './TagCard.svelte';

setupJaLocale();

beforeEach(() => {
	Nip11Registry.forgetAll();
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('TagCard.svelte', () => {
	it('tタグはハッシュタグをlumilumi検索へのリンクとして表示する', async () => {
		await render(TagCard, { tag: ['t', 'nostr'] });

		const link = page.getByRole('link', { name: '#nostr' });
		await expect.element(link).toBeVisible();
		expect(link.element().getAttribute('href')).toBe('https://lumilumi.app/search?k=1&t=nostr');
	});

	it('wordタグは文字列を表示する', async () => {
		await render(TagCard, { tag: ['word', '日本語'] });

		await expect.element(page.getByText('日本語')).toBeVisible();
	});

	it('groupタグは名前・リレーを表示し、詳細でgroupIdを確認できる', async () => {
		await render(TagCard, {
			tag: ['group', 'group-id-1', 'wss://relay.example', 'テストグループ']
		});

		await expect.element(page.getByText('テストグループ')).toBeVisible();
		await expect.element(page.getByText('relay: wss://relay.example')).toBeVisible();

		await page.getByRole('button', { name: '開く' }).click();
		await expect.element(page.getByText('group id: group-id-1')).toBeVisible();
	});

	it('serverタグはURLをリンクとして表示する', async () => {
		await render(TagCard, { tag: ['server', 'https://blossom.example'] });

		const link = page.getByRole('link', { name: 'https://blossom.example' });
		await expect.element(link).toBeVisible();
		expect(link.element().getAttribute('href')).toBe('https://blossom.example');
	});

	it('emojiタグは画像・ショートコード・画像URLを表示する', async () => {
		await render(TagCard, {
			tag: ['emoji', 'blobcat', 'https://emoji.example/blobcat.png']
		});

		await expect.element(page.getByText(':blobcat:')).toBeVisible();
		expect(page.getByRole('img', { name: 'blobcat' }).element().getAttribute('src')).toBe(
			'https://emoji.example/blobcat.png'
		);
		expect(
			page
				.getByRole('link', { name: 'https://emoji.example/blobcat.png' })
				.element()
				.getAttribute('href')
		).toBe('https://emoji.example/blobcat.png');
	});

	it('rタグはNIP-11情報と読み書きバッジを表示する', async () => {
		vi.spyOn(Nip11Registry, 'get').mockReturnValue(undefined);
		const getOrFetch = vi.spyOn(Nip11Registry, 'getOrFetch').mockResolvedValue({
			name: 'テストリレー',
			description: 'リレーの説明',
			supported_nips: [1, 11],
			limitation: { max_content_length: 1000, max_event_tags: 2000 }
		});

		await render(TagCard, { tag: ['r', 'wss://relay.example', 'read'] });

		await expect.element(page.getByText('テストリレー')).toBeVisible();
		await expect.element(page.getByText('リレーの説明')).toBeVisible();
		await expect.element(page.getByText('R', { exact: true })).toBeVisible();
		expect(getOrFetch).toHaveBeenCalledWith('wss://relay.example/');
		expect(page.getByRole('link', { name: '11' }).element().getAttribute('href')).toBe(
			'https://github.com/nostr-protocol/nips/blob/master/11.md'
		);
		await expect.element(page.getByText('Max content length: 1,000')).toBeVisible();

		await page.getByRole('button', { name: '開く' }).click();
		expect(
			page.getByRole('link', { name: 'https://relay.example/' }).element().getAttribute('href')
		).toBe('https://relay.example/');
	});

	it('NIP-11情報の取得に失敗してもリレーURLを表示する', async () => {
		vi.spyOn(Nip11Registry, 'get').mockReturnValue(undefined);
		vi.spyOn(Nip11Registry, 'getOrFetch').mockRejectedValue(new Error('failed'));

		await render(TagCard, { tag: ['relay', 'wss://broken.example'] });

		await expect.element(page.getByText('wss://broken.example')).toBeVisible();
		// 取得失敗でも展開して生タグを確認できる
		await page.getByRole('button', { name: '開く' }).click();
		await expect.element(page.getByText('relay / wss://broken.example')).toBeVisible();
	});
});
