<!-- src/lib/components/list/InsertionLine.svelte -->
<!-- Google Colab方式：カード間にホバーすると中央に＋ボタンが現れる。
     移動中は薄く常時表示。レイアウト調整はここをいじる -->
<script lang="ts">
	let {
		active,
		label,
		oninsert
	}: { active: boolean; label: string; oninsert: () => void } = $props();
</script>

<div class="group relative flex h-3 w-full items-center justify-center">
	<span
		class="absolute inset-x-0 top-1/2 border-t border-dashed border-red-400 opacity-0 transition-opacity group-hover:opacity-60 {active
			? 'opacity-30'
			: ''}"
	></span>
	<button
		type="button"
		disabled={!active}
		aria-label={label}
		class="relative flex h-5 w-5 items-center justify-center rounded-full border bg-white text-xs leading-none shadow transition-opacity dark:bg-neutral-900 {active
			? 'opacity-40 hover:opacity-100'
			: 'opacity-0 group-hover:opacity-100'}"
		onclick={() => {
			if (active) oninsert();
		}}
	>
		＋
	</button>
</div>
