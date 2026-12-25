<!-- src/lib/components/list/InsertionLine.svelte -->
<!-- 移動モードのときだけ表示する挿入先。
     Google Colab方式：カード間にホバーすると中央に＋ボタンが現れる。
     移動モードでないときは何も出ない。レイアウト調整はここをいじる -->
<script lang="ts">
	let {
		active,
		label,
		oninsert
	}: { active: boolean; label: string; oninsert: () => void } = $props();
</script>

{#if active}
	<div class="group relative flex h-3 w-full items-center justify-center">
		<span
			class="absolute inset-x-0 top-1/2 border-t border-neutral-300 opacity-30 transition-opacity group-hover:opacity-80 dark:border-neutral-600"
		></span>
		<button
			type="button"
			aria-label={label}
			class="relative flex h-5 w-5 items-center justify-center rounded-full border bg-white text-xs leading-none opacity-40 shadow transition-opacity hover:opacity-100 dark:bg-neutral-900"
			onclick={oninsert}
		>
			＋
		</button>
	</div>
{/if}
