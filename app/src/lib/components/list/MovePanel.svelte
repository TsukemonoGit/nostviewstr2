<!-- src/lib/components/list/MovePanel.svelte -->
<!-- 移動の行き先選択。位置変更・公開/プライベート・別リストを
     ユーザーから見て1つの「移動」としてここにまとめる。
     PCでは右パネル、スマホでは下シート。レイアウト調整はここ -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	let {
		side,
		canMoveToSide,
		returnTo,
		onclose,
		onreorder,
		onmovetoside
	}: {
		side: 'public' | 'private';
		canMoveToSide: boolean;
		returnTo: HTMLElement | null;
		onclose: () => void;
		onreorder: () => void;
		onmovetoside: () => void;
	} = $props();
</script>

<SidePanel label={$t('move.title')} {returnTo} {onclose}>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">{$t('move.title')}</h2>
		<button
			type="button"
			class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
			onclick={onclose}
		>
			{$t('tagEdit.close')}
		</button>
	</div>

	<div class="mt-3 space-y-2">
		<button
			type="button"
			class="block w-full rounded border border-outline-variant bg-surface px-3 py-2 text-left text-sm hover:bg-surface-container"
			onclick={onreorder}
		>
			{$t('move.reorder')}
		</button>
		<button
			type="button"
			class="block w-full rounded border border-outline-variant bg-surface px-3 py-2 text-left text-sm hover:bg-surface-container disabled:opacity-40"
			disabled={!canMoveToSide}
			onclick={onmovetoside}
		>
			{side === 'public' ? $t('tagEdit.moveToPrivate') : $t('tagEdit.moveToPublic')}
		</button>
		{#if !canMoveToSide}
			<p class="text-xs text-on-surface-variant">{$t('tagEdit.moveUnavailable')}</p>
		{/if}
		<button
			type="button"
			class="block w-full rounded border border-outline-variant bg-surface px-3 py-2 text-left text-sm hover:bg-surface-container disabled:opacity-40"
			disabled
		>
			{$t('move.toAnotherList')}
		</button>
	</div>
</SidePanel>
