import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { ListDraft } from '#lib/list/draft.svelte.ts';
import ListHeaderEditPanel from './ListHeaderEditPanel.svelte';

setupJaLocale();

describe('ListHeaderEditPanel.svelte', () => {
	it('入力中は下書きを変更せず、適用時に共通の入力欄を反映する', async () => {
		const draft = new ListDraft({
			id: '',
			sig: '',
			kind: 30000,
			pubkey: 'a'.repeat(64),
			content: '',
			created_at: 0,
			tags: [
				['d', 'existing'],
				['title', '元のタイトル']
			]
		});
		const onclose = vi.fn();
		await render(ListHeaderEditPanel, { draft, onclose });

		await expect.element(page.getByText('kind 30000· identifier: existing')).toBeVisible();
		await page.getByRole('textbox', { name: 'タイトル' }).fill('新しいタイトル');
		await page.getByRole('textbox', { name: '説明' }).fill('新しい説明');
		await page.getByRole('textbox', { name: '画像URL' }).fill('not a url');
		await expect.poll(() => document.querySelector('img')?.getAttribute('src')).toBe('not a url');
		expect([draft.title, draft.description, draft.image, draft.dirty]).toEqual([
			'元のタイトル',
			'',
			'',
			false
		]);

		await page.getByRole('button', { name: '適用' }).click();
		expect([draft.title, draft.description, draft.image, draft.dirty]).toEqual([
			'新しいタイトル',
			'新しい説明',
			'not a url',
			true
		]);
		expect(onclose).toHaveBeenCalledOnce();
	});
});
