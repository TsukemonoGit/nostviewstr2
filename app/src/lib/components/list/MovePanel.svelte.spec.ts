import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import MovePanel from './MovePanel.svelte';

setupJaLocale();

function props(count: number, canMoveToSide = true) {
	return {
		side: 'public' as const,
		count,
		canMoveToSide,
		returnTo: null,
		onclose: vi.fn(),
		onreorder: vi.fn(),
		onmovetoside: vi.fn()
	};
}

describe('MovePanel.svelte', () => {
	it('単体のときは従来の見出しと並べ替え文言を出す', async () => {
		const p = props(1);
		await render(MovePanel, p);

		await expect.element(page.getByRole('dialog', { name: '移動' })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: '同じリスト内で位置を変える' }))
			.toBeVisible();

		await page.getByRole('button', { name: '同じリスト内で位置を変える' }).click();
		expect(p.onreorder).toHaveBeenCalledOnce();

		await page.getByRole('button', { name: 'プライベートへ移す' }).click();
		expect(p.onmovetoside).toHaveBeenCalledOnce();
	});

	it('複数のときは件数付きの見出しと一括並べ替え文言を出す', async () => {
		const p = props(3, false);
		await render(MovePanel, p);

		await expect.element(page.getByRole('dialog', { name: '3件を移動' })).toBeVisible();
		await expect
			.element(page.getByRole('button', { name: '選択した3件をまとめて並べ替える' }))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'プライベートへ移す' })).toBeDisabled();
		await expect
			.element(page.getByText('プライベートタグが未復号のため移動できません'))
			.toBeVisible();
	});

	it('復号失敗時は失敗理由と再試行ボタンを出す', async () => {
		const onretryprivate = vi.fn();
		await render(MovePanel, {
			...props(1, false),
			privateState: 'error' as const,
			privateError: 'signer failed',
			onretryprivate
		});

		await expect.element(page.getByText('プライベートタグを復号できませんでした')).toBeVisible();
		await expect.element(page.getByText('signer failed')).toBeVisible();

		await page.getByRole('button', { name: '再試行' }).click();
		expect(onretryprivate).toHaveBeenCalledOnce();
	});
});
