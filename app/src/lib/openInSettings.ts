// 外部ビューアで開くときのURLテンプレート設定。localStorageに保存する。
// {entity} の部分に npub / nevent / naddr が入る。

export const DEFAULT_OPEN_IN_URL_TEMPLATE = 'https://njump.me/{entity}';
const STORAGE_KEY = 'nostviewstr2:openInUrlTemplate';
// localStorageが使えない環境でも、その場の設定変更を反映するためのキャッシュ
let currentTemplate: string | null = null;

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
		if (raw && isValidOpenInUrlTemplate(raw)) {
			currentTemplate = raw.trim();
			return currentTemplate;
		}
	} catch {
		// ストレージが使えない環境では既定値を使う
	}
	currentTemplate = DEFAULT_OPEN_IN_URL_TEMPLATE;
	return currentTemplate;
}

// 設定変更を即時反映するため、読み込み済みの値を優先して返す
export function getOpenInUrlTemplate(): string {
	return currentTemplate ?? loadOpenInUrlTemplate();
}

export function saveOpenInUrlTemplate(template: string): boolean {
	const trimmed = template.trim();
	if (!isValidOpenInUrlTemplate(trimmed)) return false;
	// 保存に失敗しても現在の画面では新しい設定を使えるようにする
	currentTemplate = trimmed;
	try {
		localStorage.setItem(STORAGE_KEY, trimmed);
		return true;
	} catch {
		return false;
	}
}
