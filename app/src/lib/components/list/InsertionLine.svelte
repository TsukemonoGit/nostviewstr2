<!-- src/lib/components/list/InsertionLine.svelte -->
<!-- 挿入ラインの見た目だけを持つ部品。レイアウト調整はここをいじる。
     active（移動中など）のときだけクリックが効く -->
<script lang="ts">
	let {
		active,
		label,
		oninsert
	}: { active: boolean; label: string; oninsert: () => void } = $props();
</script>

<button
	type="button"
	disabled={!active}
	aria-label={label}
	class="flex w-full items-center opacity-20 transition-opacity hover:opacity-100 {active
		? ''
		: 'pointer-events-none'}"
	onclick={() => {
		if (active) oninsert();
	}}
>
	<span>▶</span>
	<span class="h-0 flex-1 border-t-2 border-dashed border-red-400"></span>
	<span>◀</span>
</button>
