// src/lib/components/ui/menu.ts（新規）
export type MenuItem = {
	label: string;
	disabled?: boolean;
	onclick: (returnTo: HTMLElement) => void;
};
// セクションごとにグループ分けする。見出しは任意
export type MenuSection = {
	heading?: string;
	items: MenuItem[];
};
