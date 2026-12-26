// テーマ（ライト/ダーク）の状態管理。
// 初期値は app.html のスクリプトが html.dark を付けて決める。
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';
const MEDIA_QUERY = '(prefers-color-scheme: dark)';

// SSRでは light として描画し、クライアントの onMount 後に実際の値へ同期する
let current = $state<Theme>('light');

function applyTheme(theme: Theme) {
	current = theme;
	document.documentElement.classList.toggle('dark', theme === 'dark');
}

function hasStoredTheme(): boolean {
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		return stored === 'light' || stored === 'dark';
	} catch {
		return false;
	}
}

export function currentTheme(): Theme {
	return current;
}

// app.html が付けた class を状態に取り込む。
// 手動設定が保存されていない間は、OSの配色変更にも追従する
export function initTheme() {
	current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';

	const media = window.matchMedia(MEDIA_QUERY);
	const onMediaChange = (event: MediaQueryListEvent) => {
		// 手動で選んだ設定がある間はOS設定で上書きしない
		if (hasStoredTheme()) return;
		applyTheme(event.matches ? 'dark' : 'light');
	};

	media.addEventListener('change', onMediaChange);
	return () => media.removeEventListener('change', onMediaChange);
}

export function toggleTheme() {
	const next: Theme = current === 'dark' ? 'light' : 'dark';
	applyTheme(next);
	try {
		localStorage.setItem(STORAGE_KEY, next);
	} catch {
		// 保存できない環境でも、その場での切り替えは有効にする
	}
}
