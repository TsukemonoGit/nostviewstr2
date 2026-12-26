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
		onselectall: vi.fn(),
		onclearall: vi.fn(),
		onexecute: vi.fn()
	};
}

describe('SelectionBar.svelte', () => {
	it('件数はテキストで表示し、実行系の直接ボタンは置かない', async () => {
		const p = props();
		await render(SelectionBar, p);

		await expect.element(page.getByText('2件選択中')).toBeVisible();
		expect(page.getByRole('button', { name: '移動' }).elements()).toHaveLength(0);
		expect(page.getByRole('button', { name: '削除' }).elements()).toHaveLength(0);
	});

	it('すべて選択と選択をすべて外すはバーから直接実行できる', async () => {
		const p = props();
		await render(SelectionBar, p);

		await page.getByRole('button', { name: 'すべて選択' }).click();
		expect(p.onselectall).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: '選択をすべて外す' }).click();
		expect(p.onclearall).toHaveBeenCalledOnce();
	});

	it('実行は押した要素をコールバックに渡す', async () => {
		const p = props();
		await render(SelectionBar, p);

		const executeButton = page.getByRole('button', { name: '実行' });
		await executeButton.click();
		expect(p.onexecute).toHaveBeenCalledOnce();
		expect(p.onexecute.mock.calls[0][0]).toBe(executeButton.element());
	});
});
