import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import PanelHeader from './PanelHeader.svelte';

setupJaLocale();

describe('PanelHeader.svelte', () => {
	it('見出しと閉じるボタンを出し、閉じるで onclose を呼ぶ', async () => {
		const onclose = vi.fn();
		await render(PanelHeader, { title: '見出し', onclose });

		await expect.element(page.getByRole('heading', { name: '見出し' })).toBeVisible();
		await page.getByRole('button', { name: '閉じる' }).click();
		expect(onclose).toHaveBeenCalledOnce();
	});

	it('children を見出し内へ追加表示する', async () => {
		const onclose = vi.fn();
		const children = createRawSnippet(() => ({
			render: () => '<span>3件</span>'
		}));
		await render(PanelHeader, { title: '選択中', onclose, children });

		const heading = page.getByRole('heading').element();
		expect(heading.textContent).toContain('選択中');
		expect(heading.textContent).toContain('3件');
	});
});
