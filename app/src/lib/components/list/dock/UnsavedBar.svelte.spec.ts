import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import UnsavedBar from './UnsavedBar.svelte';

setupJaLocale();

function props(
	overrides: {
		publishing?: boolean;
		progress?: { done: number; total: number } | null;
		blockedReason?: 'notLoggedIn' | 'notOwner' | null;
	} = {}
) {
	return {
		ondiscard: vi.fn(),
		onpublish: vi.fn(),
		publishing: false,
		progress: null,
		blockedReason: null,
		...overrides
	};
}

describe('UnsavedBar.svelte', () => {
	it('書き込む・破棄ボタンを押すとコールバックが呼ばれる', async () => {
		const p = props();
		await render(UnsavedBar, p);

		await page.getByRole('button', { name: '書き込む' }).click();
		expect(p.onpublish).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: '破棄' }).click();
		expect(p.ondiscard).toHaveBeenCalledOnce();
	});

	it('書き込み中は進捗付きの文言になり、ボタンが無効になる', async () => {
		await render(UnsavedBar, props({ publishing: true, progress: { done: 1, total: 3 } }));

		const writeButton = page.getByRole('button', { name: '書き込んでいます…（1/3 応答）' });
		await expect.element(writeButton).toBeDisabled();
		await expect.element(page.getByRole('button', { name: '破棄' })).toBeDisabled();
	});

	it('ログイン要求の理由では書き込むボタンを無効にする（理由はトーストで通知する）', async () => {
		await render(UnsavedBar, props({ blockedReason: 'notLoggedIn' }));
		await expect.element(page.getByRole('button', { name: '書き込む' })).toBeDisabled();
		expect(document.body.textContent).not.toContain('ログインすると書き込めます');
	});

	it('作者以外では作者限定の理由で書き込むボタンを無効にする', async () => {
		await render(UnsavedBar, props({ blockedReason: 'notOwner' }));
		await expect.element(page.getByRole('button', { name: '書き込む' })).toBeDisabled();
		expect(document.body.textContent).not.toContain('このリストの作者ではないため書き込めません');
	});
});
