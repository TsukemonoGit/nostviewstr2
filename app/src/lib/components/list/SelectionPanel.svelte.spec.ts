import { beforeAll, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { registerLocale, setLocale } from '@konemono/svelte5-i18n';
import ja from '#lib/i18n/locales/ja.json';
import SelectionPanel from './SelectionPanel.svelte';

beforeAll(async () => {
	registerLocale('ja', ja);
	await setLocale('ja');
});

function props() {
	return {
		entries: [
			{ uid: 1, tag: ['word', 'alpha'] },
			{ uid: 2, tag: ['word', 'beta'] }
		],
		listKind: 30000,
		onclose: vi.fn(),
		ondeselect: vi.fn(),
		onjump: vi.fn(),
		onselectall: vi.fn(),
		onmove: vi.fn(),
		ondelete: vi.fn()
	};
}

describe('SelectionPanel.svelte', () => {
	it('選択中のタグを TagCard で一覧表示する', async () => {
		const p = props();
		await render(SelectionPanel, p);

		const dialog = page.getByRole('dialog', { name: '選択中のタグ' });
		await expect.element(dialog).toBeVisible();
		expect(dialog.element().textContent).toContain('alpha');
		expect(dialog.element().textContent).toContain('beta');
	});

	it('チェックを外すと個別解除、→でジャンプのコールバックを呼ぶ', async () => {
		const p = props();
		await render(SelectionPanel, p);

		const checkboxes = page.getByRole('checkbox', { name: '選択を外す' });
		await expect.element(checkboxes.nth(0)).toBeChecked();
		await checkboxes.nth(0).click();
		expect(p.ondeselect).toHaveBeenCalledWith(1);

		const jumpButtons = page.getByRole('button', { name: 'リストで表示' });
		await jumpButtons.nth(1).click();
		expect(p.onjump).toHaveBeenCalledWith(2);
	});

	it('閉じるで onclose を呼ぶ', async () => {
		const p = props();
		await render(SelectionPanel, p);

		await page.getByRole('button', { name: '閉じる' }).click();
		expect(p.onclose).toHaveBeenCalledOnce();
	});

	it('パネルからすべて選択・移動・削除を実行できる', async () => {
		const p = props();
		await render(SelectionPanel, p);

		await expect.element(page.getByText('これらのタグをどうしますか？')).toBeVisible();

		await page.getByRole('button', { name: 'すべて選択' }).click();
		expect(p.onselectall).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: '移動' }).click();
		expect(p.onmove).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: '削除' }).click();
		expect(p.ondelete).toHaveBeenCalledOnce();
	});
});
