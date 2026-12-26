// テーマ（ライト/ダーク）の状態管理。
// 初期値は app.html のスクリプトが html.dark を付けて決める。
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

// SSRでは light として描画し、クライアントの onMount 後に実際の値へ同期する
let current = $state<Theme>('light');

export function currentTheme(): Theme {
	return current;
}

// app.html が付けた class を状態に取り込む
export function initTheme() {
	current = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function toggleTheme() {
	const next: Theme = current === 'dark' ? 'light' : 'dark';
	current = next;
	document.documentElement.classList.toggle('dark', next === 'dark');
	try {
		localStorage.setItem(STORAGE_KEY, next);
	} catch {
		// 保存できない環境でも、その場での切り替えは有効にする
	}
}
