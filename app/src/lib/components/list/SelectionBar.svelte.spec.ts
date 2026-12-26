import { beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { registerLocale, setLocale } from '@konemono/svelte5-i18n';
import ja from '#lib/i18n/locales/ja.json';
import SelectionBar from './SelectionBar.svelte';

beforeAll(async () => {
	registerLocale('ja', ja);
	await setLocale('ja');
});

function props() {
	return {
		count: 2,
		onopen: vi.fn(),
		onmove: vi.fn(),
		ondelete: vi.fn(),
		onselectall: vi.fn(),
		onclearall: vi.fn()
	};
}

describe('SelectionBar.svelte', () => {
	it('件数ボタンから一覧パネルを開くコールバックに押した要素を渡す', async () => {
		const p = props();
		await render(SelectionBar, p);

		const countButton = page.getByRole('button', { name: '2件選択中' });
		await expect.element(countButton).toBeVisible();
		await countButton.click();

		expect(p.onopen).toHaveBeenCalledOnce();
		expect(p.onopen.mock.calls[0][0]).toBe(countButton.element());
	});

	it('移動・削除・✕はそれぞれのコールバックを呼ぶ', async () => {
		const p = props();
		await render(SelectionBar, p);

		const moveButton = page.getByRole('button', { name: '移動' });
		await moveButton.click();
		expect(p.onmove).toHaveBeenCalledOnce();
		expect(p.onmove.mock.calls[0][0]).toBe(moveButton.element());

		await page.getByRole('button', { name: '削除' }).click();
		expect(p.ondelete).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: '選択をすべて外す' }).click();
		expect(p.onclearall).toHaveBeenCalledOnce();
	});

	it('⋯メニューからすべて選択と選択をすべて外すを実行できる', async () => {
		const p = props();
		await render(SelectionBar, p);

		await page.getByRole('button', { name: 'その他の操作' }).click();
		await page.getByRole('menuitem', { name: 'すべて選択' }).click();
		expect(p.onselectall).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: 'その他の操作' }).click();
		await page.getByRole('menuitem', { name: '選択をすべて外す' }).click();
		expect(p.onclearall).toHaveBeenCalledOnce();
	});
});
