import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	DEFAULT_OPEN_IN_URL_TEMPLATE,
	getOpenInUrlTemplate,
	isValidOpenInUrlTemplate,
	loadOpenInUrlTemplate,
	saveOpenInUrlTemplate
} from './openInSettings.ts';

function stubStorage(initial: Record<string, string> = {}) {
	const data = new Map(Object.entries(initial));
	const localStorage = {
		getItem: vi.fn((key: string) => data.get(key) ?? null),
		setItem: vi.fn((key: string, value: string) => data.set(key, value))
	};
	vi.stubGlobal('localStorage', localStorage);
	return { data, localStorage };
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('openInSettings', () => {
	it('{entity}を含むhttp(s)URLテンプレートだけを有効とする', () => {
		expect(isValidOpenInUrlTemplate('https://njump.me/{entity}')).toBe(true);
		expect(isValidOpenInUrlTemplate('http://localhost:3000/e/{entity}')).toBe(true);
		expect(isValidOpenInUrlTemplate('https://njump.me/')).toBe(false);
		expect(isValidOpenInUrlTemplate('ftp://example.com/{entity}')).toBe(false);
		expect(isValidOpenInUrlTemplate('https://example.com/{entity} extra')).toBe(false);
	});

	it('保存値を読み込み、未設定・不正値は既定値を使う', () => {
		stubStorage();
		expect(loadOpenInUrlTemplate()).toBe(DEFAULT_OPEN_IN_URL_TEMPLATE);

		stubStorage({ 'nostviewstr2:openInUrlTemplate': 'https://snort.social/e/{entity}' });
		expect(loadOpenInUrlTemplate()).toBe('https://snort.social/e/{entity}');

		stubStorage({ 'nostviewstr2:openInUrlTemplate': 'broken' });
		expect(loadOpenInUrlTemplate()).toBe(DEFAULT_OPEN_IN_URL_TEMPLATE);
	});

	it('不正なテンプレートは保存しない', () => {
		const { localStorage } = stubStorage();
		expect(saveOpenInUrlTemplate('broken')).toBe(false);
		expect(localStorage.setItem).not.toHaveBeenCalled();

		expect(saveOpenInUrlTemplate('https://example.com/{entity}')).toBe(true);
		expect(localStorage.setItem).toHaveBeenCalledWith(
			'nostviewstr2:openInUrlTemplate',
			'https://example.com/{entity}'
		);
	});

	it('保存に失敗しても現在の画面では新しい設定を反映する', () => {
		stubStorage();
		loadOpenInUrlTemplate();
		vi.stubGlobal('localStorage', {
			getItem: vi.fn(() => null),
			setItem: vi.fn(() => {
				throw new Error('denied');
			})
		});

		expect(saveOpenInUrlTemplate('https://example.com/{entity}')).toBe(false);
		expect(getOpenInUrlTemplate()).toBe('https://example.com/{entity}');
	});
});
