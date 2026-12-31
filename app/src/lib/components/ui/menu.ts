// src/lib/components/ui/menu.ts（新規）
import type { Component } from 'svelte';
export type MenuItem = {
	label: string;
	disabled?: boolean;
	onclick: (returnTo: HTMLElement) => void;
	icon?: Component<{ size?: number; class?: string }>;
};
// セクションごとにグループ分けする。見出しは任意
export type MenuSection = {
	heading?: string;
	items: MenuItem[];
};
