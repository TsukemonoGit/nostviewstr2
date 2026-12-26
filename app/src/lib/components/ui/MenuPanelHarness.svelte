<!-- テスト用: Menu から SidePanel を開くフォーカスの受け渡しを再現するハーネス -->
<script lang="ts">
	import { createRawSnippet } from 'svelte';
	import SidePanel from './SidePanel.svelte';
	import type { MenuSection } from './menu';
	import Menu from './Menu.svelte';

	let open = $state(false);
	let returnTo = $state<HTMLElement | null>(null);

	const sections: MenuSection[] = [
		{
			items: [
				{
					label: 'パネルを開く',
					onclick: (trigger: HTMLElement) => {
						returnTo = trigger;
						open = true;
					}
				}
			]
		}
	];

	const panelChildren = createRawSnippet(() => ({
		render: () => '<div><input aria-label="パネル内の入力欄" /></div>'
	}));
</script>

<Menu label="操作メニュー" {sections} />
{#if open}
	<SidePanel label="テストパネル" {returnTo} onclose={() => (open = false)}>
		{@render panelChildren()}
	</SidePanel>
{/if}
