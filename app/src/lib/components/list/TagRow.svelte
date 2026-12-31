<!-- src/lib/components/list/TagRow.svelte -->
<!-- タグ1行。第一階層は [選択] [✎編集] [⋯] だけ。
     移動・削除は⋯メニューの中。レイアウト調整はここ -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '@konemono/svelte5-i18n';
	import CardMenu from '#lib/components/list/CardMenu.svelte';

	let {
		tag,
		selected,
		moving,
		onselect,
		onedit,
		onmove,
		ondelete,
		children
	}: {
		tag: string[];
		selected: boolean;
		moving: boolean;
		onselect: () => void;
		onedit: () => void;
		onmove: (returnTo: HTMLElement) => void;
		ondelete: () => void;
		children: Snippet;
	} = $props();
</script>

<div
	class=" flex items-start gap-2 rounded border border-outline-variant bg-surface p-3 {moving
		? 'outline-2 outline-primary'
		: ''}"
>
	<div class="min-w-0 flex-1">
		{@render children()}
	</div>
	<div class="flex shrink-0 gap-1">
		<CardMenu {tag} {onmove} {ondelete} {onedit} />
	</div>
	<input
		type="checkbox"
		class="mt-2"
		checked={selected}
		onchange={(event) => {
			// 権限チェックで編集がブロックされた場合、ブラウザが切り替えた見た目を元に戻す。
			// 許可された場合は選択状態の更新で checked が改めて反映される
			event.currentTarget.checked = selected;
			onselect();
		}}
		aria-label={$t('tagRow.select')}
	/>
</div>
