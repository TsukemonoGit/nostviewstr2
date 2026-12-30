// 外部ビューアで開くときのURLテンプレート設定。localStorageに保存する。
// {entity} の部分に npub / nevent / naddr が入る。

export const DEFAULT_OPEN_IN_URL_TEMPLATE = 'https://njump.me/{entity}';
const STORAGE_KEY = 'nostviewstr2:openInUrlTemplate';

// URLとして解釈でき、http(s)で、{entity}を含むテンプレートだけを許可する
export function isValidOpenInUrlTemplate(template: string): boolean {
	const trimmed = template.trim();
	if (!trimmed.includes('{entity}')) return false;
	if (/\s/.test(trimmed)) return false;
	try {
		const url = new URL(trimmed.replaceAll('{entity}', 'x'));
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

export function loadOpenInUrlTemplate(): string {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw && isValidOpenInUrlTemplate(raw)) return raw.trim();
	} catch {
		// ストレージが使えない環境では既定値を使う
	}
	return DEFAULT_OPEN_IN_URL_TEMPLATE;
}

export function saveOpenInUrlTemplate(template: string): boolean {
	const trimmed = template.trim();
	if (!isValidOpenInUrlTemplate(trimmed)) return false;
	try {
		localStorage.setItem(STORAGE_KEY, trimmed);
	} catch {
		// 保存できなくても呼び出し側で失敗にはしない
	}
	return true;
}
