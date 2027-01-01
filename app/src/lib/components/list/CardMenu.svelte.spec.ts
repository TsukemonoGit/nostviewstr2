import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import CardMenu from './CardMenu.svelte';

setupJaLocale();

afterEach(() => {
	vi.unstubAllGlobals();
});

function props(tag: string[]) {
	return { tag, onmove: vi.fn(), ondelete: vi.fn(), onedit: vi.fn() };
}

describe('CardMenu.svelte', () => {
	it('tタグは外部ビューアでは開けず、コピー項目も出ない', async () => {
		await render(CardMenu, props(['t', 'nostr']));

		await page.getByRole('button', { name: 'メニュー' }).click();

		await expect.element(page.getByRole('menuitem', { name: '外部ビューアで開く' })).toBeDisabled();
		await expect.element(page.getByRole('menuitem', { name: '生JSONを見る' })).toBeEnabled();
		await expect.element(page.getByText('npubをコピー')).not.toBeInTheDocument();
	});

	it('pタグはnpubをコピーでき、njumpで開ける', async () => {
		await render(CardMenu, props(['p', 'a'.repeat(64)]));

		await page.getByRole('button', { name: 'メニュー' }).click();

		await expect.element(page.getByRole('menuitem', { name: 'npubをコピー' })).toBeEnabled();
		await expect.element(page.getByRole('menuitem', { name: '外部ビューアで開く' })).toBeEnabled();
	});

	it('eタグはneventをコピーできる', async () => {
		await render(CardMenu, props(['e', 'b'.repeat(64)]));

		await page.getByRole('button', { name: 'メニュー' }).click();

		await expect.element(page.getByRole('menuitem', { name: 'neventをコピー' })).toBeEnabled();
	});

	it('aタグはnaddrをコピーできる', async () => {
		await render(CardMenu, props(['a', `30000:${'a'.repeat(64)}:mylist`]));

		await page.getByRole('button', { name: 'メニュー' }).click();

		await expect.element(page.getByRole('menuitem', { name: 'naddrをコピー' })).toBeEnabled();
	});

	it('編集メニューから編集操作を実行する', async () => {
		const p = props(['t', 'nostr']);
		await render(CardMenu, p);

		await page.getByRole('button', { name: 'メニュー' }).click();
		await page.getByRole('menuitem', { name: '編集' }).click();
		expect(p.onedit).toHaveBeenCalledOnce();
	});
});
