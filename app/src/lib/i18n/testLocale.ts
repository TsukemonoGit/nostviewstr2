// src/lib/i18n/testLocale.ts
// テスト用の日本語ロケール初期化。各 spec の beforeAll から呼ぶ
import { beforeAll } from 'vitest';
import { registerLocale, setLocale } from '@konemono/svelte5-i18n';
import ja from './locales/ja.json';

export function setupJaLocale() {
	beforeAll(async () => {
		registerLocale('ja', ja);
		await setLocale('ja');
	});
}
