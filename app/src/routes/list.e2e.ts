import { expect, test } from '@playwright/test';

// デバッグ用の固定 npub（src/lib/vitest-examples/constants.ts の testNpub と同じ）
const TEST_NPUB = 'npub12egp0pvh2f0fp6sk5nt6ncehqzkz8zsma8dl8agf8p3f98v6resqku4w26';

test('トップページからリスト画面へ移動して表示できる', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL(new RegExp(`/${TEST_NPUB}/30000$`));
	await expect(page.getByRole('main')).toBeVisible();
});
