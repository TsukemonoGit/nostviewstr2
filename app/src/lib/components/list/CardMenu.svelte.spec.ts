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
	return { tag, onmove: vi.fn(), ondelete: vi.fn() };
}

describe('CardMenu.svelte', () => {
	it('tタグは値をコピーできるが外部ビューアでは開けない', async () => {
		await render(CardMenu, props(['t', 'nostr']));

		await page.getByRole('button', { name: 'メニュー' }).click();

		await expect.element(page.getByRole('menuitem', { name: '値をコピー' })).toBeEnabled();
		await expect.element(page.getByRole('menuitem', { name: 'njumpで開く' })).toBeDisabled();
		await expect.element(page.getByRole('menuitem', { name: '生JSONを見る' })).toBeEnabled();
	});

	it('pタグは値のコピーとnjumpで開くが使える', async () => {
		await render(CardMenu, props(['p', 'a'.repeat(64)]));

		await page.getByRole('button', { name: 'メニュー' }).click();

		await expect.element(page.getByRole('menuitem', { name: '値をコピー' })).toBeEnabled();
		await expect.element(page.getByRole('menuitem', { name: 'njumpで開く' })).toBeEnabled();
	});
});
