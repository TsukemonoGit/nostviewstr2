import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { nip19 } from 'nostr-tools';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import TagAddPanel from './TagAddPanel.svelte';

setupJaLocale();

const PUBKEY = 'a'.repeat(64);

describe('TagAddPanel.svelte', () => {
	it('ユーザーのnpubを入力して追加するとpタグに変換して通知する', async () => {
		const onadd = vi.fn();
		await render(TagAddPanel, { existingTags: [], onclose: () => {}, onadd });

		await page.getByLabelText('pubkey').fill(nip19.npubEncode(PUBKEY));
		await page.getByRole('button', { name: '追加' }).click();

		expect(onadd).toHaveBeenCalledWith(['p', PUBKEY]);
	});

	it('種類を切り替えると入力欄が変わり、入力値を持ち越さない', async () => {
		const onadd = vi.fn();
		await render(TagAddPanel, { existingTags: [], onclose: () => {}, onadd });

		await page.getByLabelText('pubkey').fill('before');
		await page.getByRole('combobox', { name: 'タグの種類' }).selectOptions('t');

		// 前の種類の入力値は消え、tタグ用の入力欄になる
		expect(page.getByLabelText('pubkey').elements()).toHaveLength(0);
		await page.getByLabelText('hashtag').fill('#nostr');
		await page.getByRole('button', { name: '追加' }).click();

		expect(onadd).toHaveBeenCalledWith(['t', 'nostr']);
	});

	it('不正な入力はエラーを表示して追加しない', async () => {
		const onadd = vi.fn();
		await render(TagAddPanel, { existingTags: [], onclose: () => {}, onadd });

		await page.getByLabelText('pubkey').fill('broken');
		await page.getByRole('button', { name: '追加' }).click();

		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent('有効なnpub / nprofile / pubkeyを入力してください');
		expect(onadd).not.toHaveBeenCalled();
	});

	it('必須項目が空ならエラーを表示する', async () => {
		const onadd = vi.fn();
		await render(TagAddPanel, { existingTags: [], onclose: () => {}, onadd });

		await page.getByRole('button', { name: '追加' }).click();

		await expect.element(page.getByRole('alert')).toHaveTextContent('必須項目を入力してください');
		expect(onadd).not.toHaveBeenCalled();
	});

	it('同じタグがすでにある場合は重複エラーを表示する', async () => {
		const onadd = vi.fn();
		await render(TagAddPanel, {
			existingTags: [['p', PUBKEY]],
			onclose: () => {},
			onadd
		});

		await page.getByLabelText('pubkey').fill(nip19.npubEncode(PUBKEY));
		await page.getByRole('button', { name: '追加' }).click();

		await expect.element(page.getByRole('alert')).toHaveTextContent('同じタグがすでにあります');
		expect(onadd).not.toHaveBeenCalled();
	});
});
