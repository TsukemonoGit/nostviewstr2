<!-- src/lib/components/list/CardMenu.svelte -->
<!-- カードの⋯メニューの項目だけを持つ。見た目・キー操作は ui/Menu -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import Menu from '#lib/components/ui/Menu.svelte';

	let {
		onmove,
		ondelete
	}: {
		onmove: (returnTo: HTMLElement) => void;
		ondelete: () => void;
	} = $props();
</script>

<Menu
	label={$t('cardMenu.title')}
	sections={[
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
	]}
/>
