<!-- src/lib/components/list/MovePanel.svelte -->
<!-- 移動の行き先選択。位置変更・公開/プライベート・別リストを
     ユーザーから見て1つの「移動」としてここにまとめる。
     単体でも複数選択でも同じパネルを使う。レイアウト調整はここ -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	let {
		side,
		count,
		canMoveToSide,
		returnTo,
		onclose,
		onreorder,
		onmovetoside
	}: {
		side: 'public' | 'private';
		count: number;
		canMoveToSide: boolean;
		returnTo: HTMLElement | null;
		onclose: () => void;
		onreorder: () => void;
		onmovetoside: () => void;
	} = $props();

	const title = $derived(count > 1 ? $t('move.titleCount', { count }) : $t('move.title'));
	const reorderLabel = $derived(
		count > 1 ? $t('move.reorderMulti', { count }) : $t('move.reorder')
	);
</script>

<SidePanel label={title} {returnTo} {onclose}>
	<div class="flex items-center justify-between gap-2">
		<h2 class="font-bold">{title}</h2>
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
			{reorderLabel}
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
