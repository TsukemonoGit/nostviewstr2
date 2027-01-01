import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import SidePanel from './SidePanel.svelte';
import '../../../routes/layout.css';

function makeChildren() {
	return createRawSnippet(() => ({
		render: () => '<div><button type="button">閉じる</button><input aria-label="名前" /></div>'
	}));
}

describe('SidePanel.svelte', () => {
	it('スマホでは全幅、中間幅では下中央、大画面では親カラム内に表示する', async () => {
		const originalWidth = window.innerWidth;
		const originalHeight = window.innerHeight;
		const host = document.createElement('div');
		host.style.width = '384px';
		document.body.append(host);
		try {
			for (const width of [390, 639, 640, 900, 1279, 1280, 1440]) {
				await page.viewport(width, 800);
				const view = await render(
					SidePanel,
					{ label: '編集', onclose: () => {}, children: makeChildren() },
					{ baseElement: host }
				);
				await expect.element(page.getByRole('dialog', { name: '編集' })).toBeVisible();
				const panel = document.querySelector<HTMLElement>('[role="dialog"]');
				expect(panel).not.toBeNull();
				const rect = panel!.getBoundingClientRect();
				if (width < 640) {
					expect(rect.width).toBeCloseTo(width);
					expect(rect.left).toBeCloseTo(0);
					expect(rect.bottom).toBeCloseTo(window.innerHeight);
				} else if (width < 1280) {
					expect(rect.width).toBeCloseTo(Math.min(width - 32, 576));
					expect(rect.left).toBeCloseTo((width - rect.width) / 2);
					expect(rect.bottom).toBeCloseTo(window.innerHeight);
				} else {
					expect(getComputedStyle(panel!).position).toBe('static');
					expect(rect.width).toBeCloseTo(host.getBoundingClientRect().width);
				}
				await view.unmount();
			}
		} finally {
			host.remove();
			await page.viewport(originalWidth, originalHeight);
		}
	});

	it('開くと入力欄へフォーカスし、Escapeで閉じる通知をする', async () => {
		const onclose = vi.fn();
		await render(SidePanel, { label: '編集', onclose, children: makeChildren() });

		await expect.element(page.getByRole('dialog', { name: '編集' })).toBeVisible();
		await expect.element(page.getByLabelText('名前')).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		expect(onclose).toHaveBeenCalledOnce();
	});

	it('閉じるときに指定したreturnToへフォーカスを戻す', async () => {
		const returnTo = document.createElement('button');
		returnTo.textContent = '戻り先';
		document.body.append(returnTo);
		returnTo.focus();

		const view = await render(SidePanel, {
			label: '編集',
			onclose: () => {},
			returnTo,
			children: makeChildren()
		});
		await expect.element(page.getByRole('dialog', { name: '編集' })).toBeVisible();

		await view.unmount();
		expect(document.activeElement).toBe(returnTo);
		returnTo.remove();
	});
});
