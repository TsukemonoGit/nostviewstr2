<!-- src/lib/components/list/InsertionLine.svelte -->
<!-- 移動モードのときだけ表示する挿入先。
     全幅がボタンで、「線・ここに移動・線」を横並びで表示する。
     外枠は常に高さ0のため、移動モードの切り替えで高さは変わらない -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	let {
		active,
		label,
		oninsert
	}: { active: boolean; label: string; oninsert: () => void } = $props();
</script>

<div class="relative h-0 w-full">
	{#if active}
		<button
			type="button"
			aria-label={label}
			class="group absolute inset-x-0 -top-3 z-10 flex h-6 cursor-pointer items-center gap-2 px-2 text-blue-600 focus-visible:outline-none dark:text-blue-400"
			onclick={oninsert}
		>
			<span
				class="h-0.5 flex-1 rounded-full bg-current opacity-40 group-hover:opacity-100 group-focus-visible:opacity-100"
			></span>
			<span
				class="flex h-6 items-center rounded-full border border-current bg-white px-3 text-xs font-medium whitespace-nowrap group-hover:bg-blue-600 group-hover:text-white group-focus-visible:bg-blue-600 group-focus-visible:text-white dark:bg-neutral-900 dark:group-hover:bg-blue-500 dark:group-focus-visible:bg-blue-500"
			>
				{$t('list.moveHere')}
			</span>
			<span
				class="h-0.5 flex-1 rounded-full bg-current opacity-40 group-hover:opacity-100 group-focus-visible:opacity-100"
			></span>
		</button>
	{/if}
</div>