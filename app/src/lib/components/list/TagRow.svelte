<!-- src/lib/components/list/TagRow.svelte -->
<!-- タグ1行。第一階層は [選択] [✎編集] [⋯] だけ。
     移動・削除は⋯メニューの中。レイアウト調整はここ -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '@konemono/svelte5-i18n';
	import { Pencil } from '@lucide/svelte';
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

<div class="flex items-start gap-2 rounded-2xl {moving ? 'outline-2 outline-primary' : ''}">
	<input
		type="checkbox"
		class="mt-3.5 h-4 w-4 shrink-0 accent-primary"
		checked={selected}
		onchange={(event) => {
			// 権限チェックで編集がブロックされた場合、ブラウザが切り替えた見た目を元に戻す。
			// 許可された場合は選択状態の更新で checked が改めて反映される
			event.currentTarget.checked = selected;
			onselect();
		}}
		aria-label={$t('tagRow.select')}
	/>
	<div class="min-w-0 flex-1">
		{@render children()}
	</div>
	<div class="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-center">
		<button type="button" class="icon-button" aria-label={$t('tagEdit.title')} onclick={onedit}>
			<Pencil size={15} aria-hidden="true" />
		</button>
		<CardMenu {tag} {onmove} {ondelete} />
	</div>
</div>
