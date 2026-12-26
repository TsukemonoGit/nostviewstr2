import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Menu from './Menu.svelte';
import MenuPanelHarness from './MenuPanelHarness.svelte';

describe('Menu.svelte', () => {
	it('下に余白がないときは上に開く', async () => {
		await render(Menu, {
			label: 'メニュー',
			sections: [{ items: [{ label: '項目', onclick: () => {} }] }]
		});

		const trigger = page.getByRole('button', { name: 'メニュー' });
		await expect.element(trigger).toBeInTheDocument();
		const triggerElement = trigger.element() as HTMLElement;
		// 画面下端に置いて、下に開く余白がない状態を作る
		triggerElement.style.position = 'fixed';
		triggerElement.style.right = '0';
		triggerElement.style.bottom = '0';

		await trigger.click();
		await expect.element(page.getByRole('menu')).toBeVisible();

		const menuElement = page.getByRole('menu').element();
		const triggerRect = triggerElement.getBoundingClientRect();
		const menuRect = menuElement.getBoundingClientRect();
		expect(menuRect.bottom).toBeLessThanOrEqual(triggerRect.top);
	});

	it('項目を選ぶと閉じてコールバックにトリガーを渡す', async () => {
		const onclick = vi.fn();
		await render(Menu, {
			label: 'メニュー',
			sections: [
				{
					items: [
						{ label: '移動', onclick },
						{ label: '削除', disabled: true, onclick: () => {} }
					]
				}
			]
		});

		const trigger = page.getByRole('button', { name: 'メニュー' });
		await expect.element(trigger).toBeInTheDocument();
		const triggerElement = trigger.element();
		await trigger.click();
		await expect.element(page.getByRole('menu')).toBeVisible();

		await expect
			.element(page.getByRole('menuitem', { name: '削除' }))
			.toHaveAttribute('aria-disabled', 'true');

		await page.getByRole('menuitem', { name: '移動' }).click();
		expect(onclick).toHaveBeenCalledOnce();
		expect(onclick).toHaveBeenCalledWith(triggerElement);
		await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
	});

	it('メニューから開いたパネルへフォーカスを移し、閉じるとメニューへ戻す', async () => {
		await render(MenuPanelHarness);

		const trigger = page.getByRole('button', { name: '操作メニュー' });
		await trigger.click();
		await page.getByRole('menuitem', { name: 'パネルを開く' }).click();

		const dialog = page.getByRole('dialog', { name: 'テストパネル' });
		await expect.element(dialog).toBeVisible();
		await expect.element(page.getByLabelText('パネル内の入力欄')).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		await expect.element(dialog).not.toBeInTheDocument();
		await expect.element(trigger).toHaveFocus();
	});
});
