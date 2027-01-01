import { describe, expect, it } from 'vitest';
import { formatCreatedAt } from './time.ts';

describe('formatCreatedAt', () => {
	it.each(['ja', 'en'])('%s ロケールでUnix秒を日時に変換する', (locale) => {
		const expected = new Date(1700000000000).toLocaleString(locale);
		expect(formatCreatedAt(1700000000, locale)).toBe(expected);
	});
});
