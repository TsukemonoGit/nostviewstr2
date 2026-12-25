<!-- src/lib/components/list/CardMenu.svelte -->
<!-- カードの⋯メニューの項目だけを持つ。見た目・キー操作は ui/Menu。
     pタグではユーザー向けセクションも出す -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import Menu, { type MenuSection } from '#lib/components/ui/Menu.svelte';

	let {
		tag,
		onmove,
		ondelete
	}: {
		tag: string[];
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
		...(tag[0] === 'p'
			? [
					{
						heading: $t('cardMenu.author'),
						items: [
							{ label: $t('cardMenu.viewProfile'), disabled: true, onclick: () => {} },
							{ label: $t('cardMenu.viewLists'), disabled: true, onclick: () => {} },
							{ label: $t('cardMenu.copyNpub'), disabled: true, onclick: () => {} }
						]
					}
				]
			: []),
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
