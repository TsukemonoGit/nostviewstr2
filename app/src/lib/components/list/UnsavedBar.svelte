<!-- src/lib/components/list/UnsavedBar.svelte -->
<script lang="ts">
	let { ondiscard }: { ondiscard: () => void } = $props();
</script>

<div
	class="mt-4 flex items-center gap-2 rounded border border-outline-variant bg-surface p-2 text-sm"
>
	<span>未保存の変更があります</span>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
		disabled
	>
		書き込み（未実装）
	</button>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
		onclick={ondiscard}
	>
		破棄
	</button>
</div>
