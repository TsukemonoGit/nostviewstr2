import { expect, test } from '@playwright/test';

// デバッグ用の固定 npub と pubkey（src/lib/vitest-examples/constants.ts の testNpub と同じ）
const TEST_NPUB = 'npub1sjcvg64knxkrt6ev52rywzu9uzqakgy8ehhk8yezxmpewsthst6sw3jqcw';
const TEST_PUBKEY = '84b0c46ab699ac35eb2ca286470b85e081db2087cdef63932236c397417782f5';

test('トップページからリスト画面へ移動して表示できる', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(new RegExp(`/${TEST_NPUB}/30000$`));
	// レイアウトのkind 10002デバッグ表示にもpubkeyがあるため、本文エリアに限定して確認する
	const content = page.locator('div.mx-auto');
	await expect(content.getByText(`pubkey: ${TEST_PUBKEY}`)).toBeVisible();
	await expect(content.getByText('kind: 30000')).toBeVisible();
});
