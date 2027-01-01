import { expect, test } from '@playwright/test';

// デバッグ用の固定 npub と pubkey（src/lib/vitest-examples/constants.ts の testNpub と同じ）
const TEST_NPUB = 'npub12egp0pvh2f0fp6sk5nt6ncehqzkz8zsma8dl8agf8p3f98v6resqku4w26';
const TEST_PUBKEY = '5650178597525e90ea16a4d7a9e33700ac238a1be9dbf3f5093862929d9a1e60';

test('トップページからリスト画面へ移動して表示できる', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(new RegExp(`/${TEST_NPUB}/30000$`));
	// レイアウトのkind 10002デバッグ表示にもpubkeyがあるため、本文エリアに限定して確認する
	const content = page.locator('div.mx-auto');
	await expect(content.getByText(`pubkey: ${TEST_PUBKEY}`)).toBeVisible();
	await expect(content.getByText('kind: 30000')).toBeVisible();
});
