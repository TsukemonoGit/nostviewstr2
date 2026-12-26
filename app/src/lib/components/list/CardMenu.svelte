<!-- src/lib/components/list/CardMenu.svelte -->
<!-- カードの⋯メニューはタグ操作だけ。ユーザー操作はUserSummary側のメニュー -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import type { MenuSection } from '../ui/menu';
	import Menu from '../ui/Menu.svelte';

	let {
		onmove,
		ondelete
	}: {
		onmove: (returnTo: HTMLElement) => void;
		ondelete: () => void;
	} = $props();

	const sections = $derived<MenuSection[]>([
		{
			items: [
				{ label: $t('cardMenu.move'), onclick: onmove },
				{ label: $t('cardMenu.delete'), onclick: () => ondelete() }
			]
		},
		{
			items: [
				{ label: $t('cardMenu.copyValue'), disabled: true, onclick: () => {} },
				{ label: $t('cardMenu.openIn'), disabled: true, onclick: () => {} },
				{ label: $t('cardMenu.rawJson'), disabled: true, onclick: () => {} }
			]
		}
	]);
</script>

<Menu label={$t('cardMenu.title')} {sections} />
