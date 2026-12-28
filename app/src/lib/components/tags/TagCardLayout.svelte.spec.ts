import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import TagCardLayout from './TagCardLayout.svelte';

setupJaLocale();

// 各スニペットは文字列を1つだけ返すので、共通の生成関数にまとめる
function textSnippet(text: string) {
	return createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));
}

describe('TagCardLayout.svelte', () => {
	it('詳細ボタンで開閉し、aria-expanded に状態を反映する', async () => {
		await render(TagCardLayout, {
			header: textSnippet('ヘッダー'),
			detail: textSnippet('詳細内容')
		});

		const button = page.getByRole('button', { name: '開く' });
		expect(button.element().getAttribute('aria-expanded')).toBe('false');
		expect(page.getByText('詳細内容').elements()).toHaveLength(0);

		await button.click();
		const opened = page.getByRole('button', { name: '閉じる' });
		expect(opened.element().getAttribute('aria-expanded')).toBe('true');
		await expect.element(page.getByText('詳細内容')).toBeVisible();

		await opened.click();
		expect(page.getByRole('button', { name: '開く' }).element().getAttribute('aria-expanded')).toBe(
			'false'
		);
		expect(page.getByText('詳細内容').elements()).toHaveLength(0);
	});
});
