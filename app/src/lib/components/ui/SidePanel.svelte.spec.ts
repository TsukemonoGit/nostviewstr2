import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import SidePanel from './SidePanel.svelte';

function makeChildren() {
	return createRawSnippet(() => ({
		render: () => '<div><button type="button">閉じる</button><input aria-label="名前" /></div>'
	}));
}

describe('SidePanel.svelte', () => {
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
