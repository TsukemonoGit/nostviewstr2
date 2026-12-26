<!-- src/lib/components/list/SelectionBar.svelte -->
<script lang="ts">
	let { count, ondelete, onclear }: { count: number; ondelete: () => void; onclear: () => void } =
		$props();
</script>

<div
	class="mt-4 flex items-center gap-2 rounded border border-outline-variant bg-surface p-2 text-sm"
>
	<span>選択中：{count}件</span>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
		onclick={ondelete}
	>
		一括削除
	</button>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
		onclick={onclear}
	>
		選択解除
	</button>
</div>
