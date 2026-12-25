<!-- src/lib/components/list/MovePanel.svelte -->
<!-- 移動の行き先選択。位置変更・公開/プライベート・別リストを
     ユーザーから見て1つの「移動」としてここにまとめる。
     PCでは右パネル、スマホでは下シート。レイアウト調整はここ -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import { onDestroy, onMount } from 'svelte';

	let {
		side,
		canMoveToSide,
		onclose,
		onreorder,
		onmovetoside
	}: {
		side: 'public' | 'private';
		canMoveToSide: boolean;
		onclose: () => void;
		onreorder: () => void;
		onmovetoside: () => void;
	} = $props();

	let panel = $state<HTMLDivElement>();
	let previous: HTMLElement | null = null;
	onMount(() => {
		previous = document.activeElement as HTMLElement | null;
		panel?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
	});
	onDestroy(() => previous?.focus());
</script>

<div
	bind:this={panel}
	class="fixed inset-x-0 bottom-0 z-10 rounded-t-xl border bg-white p-4 shadow-lg md:inset-x-auto md:top-0 md:right-0 md:bottom-0 md:w-80 md:rounded-none dark:border-neutral-700 dark:bg-neutral-900"
	role="dialog"
	aria-label={$t('move.title')}
>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">{$t('move.title')}</h2>
		<button type="button" class="rounded border px-2 py-1 text-xs" onclick={onclose}>
			{$t('tagEdit.close')}
		</button>
	</div>

	<div class="mt-3 space-y-2">
		<button type="button" class="block w-full rounded border px-3 py-2 text-left text-sm" onclick={onreorder}>
			{$t('move.reorder')}
		</button>
		<button
			type="button"
			class="block w-full rounded border px-3 py-2 text-left text-sm disabled:opacity-40"
			disabled={!canMoveToSide}
			onclick={onmovetoside}
		>
			{side === 'public' ? $t('tagEdit.moveToPrivate') : $t('tagEdit.moveToPublic')}
		</button>
		{#if !canMoveToSide}
			<p class="text-xs text-neutral-500">{$t('tagEdit.moveUnavailable')}</p>
		{/if}
		<button
			type="button"
			class="block w-full rounded border px-3 py-2 text-left text-sm disabled:opacity-40"
			disabled
		>
			{$t('move.toAnotherList')}
		</button>
	</div>
</div>
