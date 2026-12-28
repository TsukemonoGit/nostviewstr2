import { describe, expect, it } from 'vitest';
import ja from './locales/ja.json';
import en from './locales/en.json';

// ネストしたロケールJSONを "a.b.c" 形式のキー一覧へ平坦化する
function flatten(value: Record<string, unknown>, prefix = ''): string[] {
	return Object.entries(value).flatMap(([key, child]) =>
		typeof child === 'object' && child !== null
			? flatten(child as Record<string, unknown>, `${prefix}${key}.`)
			: [`${prefix}${key}`]
	);
}

describe('locales', () => {
	it('ja と en のキー構成が一致する', () => {
		const jaKeys = flatten(ja).sort();
		const enKeys = flatten(en).sort();

		expect(jaKeys).toEqual(enKeys);
	});
});
