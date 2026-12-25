<!-- src/lib/components/list/InsertionLine.svelte -->
<!-- 移動モードのときだけ表示する挿入先。
     カード間にホバーすると中央に「ここに移動」ボタンが現れる。
     移動モードでないときは何も出ない。レイアウト調整はここをいじる -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	let {
		active,
		label,
		oninsert
	}: { active: boolean; label: string; oninsert: () => void } = $props();
</script>

{#if active}
	<div class="group relative flex h-0 w-full items-center justify-center">
		<span
			class="absolute inset-x-0 top-1/2 border-t border-neutral-300 opacity-30 transition-opacity group-hover:opacity-80 dark:border-neutral-600"
		></span>
		<button
			type="button"
			aria-label={label}
			class="absolute top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border bg-white px-2 py-0.5 text-xs leading-none opacity-40 shadow transition-opacity hover:opacity-100 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-100"
			onclick={oninsert}
		>
			{$t('list.moveHere')}
		</button>
	</div>
{/if}
