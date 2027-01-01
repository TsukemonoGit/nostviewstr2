import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import TagCardLayout from './TagCardLayout.svelte';

// 各スニペットは文字列を1つだけ返すので、共通の生成関数にまとめる
function textSnippet(text: string) {
	return createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));
}

describe('TagCardLayout.svelte', () => {
	it('ヘッダーと本文を表示する', async () => {
		await render(TagCardLayout, {
			header: textSnippet('ヘッダー'),
			children: textSnippet('本文')
		});

		await expect.element(page.getByText('ヘッダー')).toBeVisible();
		await expect.element(page.getByText('本文')).toBeVisible();
	});
});
