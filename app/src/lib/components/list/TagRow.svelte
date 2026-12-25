<!-- src/lib/components/list/TagRow.svelte -->
<!-- タグ1行（選択チェック＋カード＋操作ボタン）。レイアウト調整はここ -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '@konemono/svelte5-i18n';
	let {
		selected,
		moving,
		onselect,
		onmove,
		onedit,
		ondelete,
		children
	}: {
		selected: boolean;
		moving: boolean;
		onselect: () => void;
		onmove: () => void;
		onedit: () => void;
		ondelete: () => void;
		children: Snippet;
	} = $props();
</script>

<div class="flex items-start gap-2">
	<input
		type="checkbox"
		class="mt-2"
		checked={selected}
		onchange={onselect}
		aria-label="選択"
	/>
	<div class="min-w-0 flex-1">
		{@render children()}
	</div>
	<div class="flex shrink-0 gap-1">
		<button type="button" class="rounded border px-2 py-1 text-xs" onclick={onmove}>
			{moving ? '移動中' : '移動'}
		</button>
		<button
			type="button"
			class="rounded border px-2 py-1 text-xs"
			aria-label={$t('tagEdit.title')}
			onclick={onedit}
		>
			✎
		</button>
		<button type="button" class="rounded border px-2 py-1 text-xs" onclick={ondelete}>
			削除
		</button>
	</div>
</div>
