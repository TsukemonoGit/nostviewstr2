<!-- src/lib/components/list/panels/MovePanel.svelte -->
<!-- 移動の行き先選択。位置変更・公開/プライベート・別リストを
     ユーザーから見て1つの「移動」としてここにまとめる。
     単体でも複数選択でも同じパネルを使う。レイアウト調整はここ -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';
	import type { PrivateState } from '#lib/components/list/listEditor.svelte.ts';

	let {
		side,
		count,
		canMoveToSide,
		privateState,
		privateError = null,
		returnTo,
		onclose,
		onreorder,
		onmovetoside,
		onretryprivate
	}: {
		side: 'public' | 'private';
		count: number;
		canMoveToSide: boolean;
		// 未指定なら従来の「未復号」表示にする
		privateState?: PrivateState;
		privateError?: string | null;
		returnTo: HTMLElement | null;
		onclose: () => void;
		onreorder: () => void;
		onmovetoside: () => void;
		onretryprivate?: () => void;
	} = $props();

	const title = $derived(count > 1 ? $t('move.titleCount', { count }) : $t('move.title'));
	const reorderLabel = $derived(
		count > 1 ? $t('move.reorderMulti', { count }) : $t('move.reorder')
	);
</script>

<SidePanel label={title} {returnTo} {onclose}>
	<PanelHeader {title} {onclose} />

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
			{#if privateState === 'error'}
				<!-- トーストを閉じても再試行できるよう、Dialog 内にも入口を残す（キーボード操作のため） -->
				<div class="space-y-2">
					<p class="text-xs text-error">{$t('list.privateDecryptFailed')}</p>
					{#if privateError}
						<p class="text-xs text-on-surface-variant">{privateError}</p>
					{/if}
					{#if onretryprivate}
						<button
							type="button"
							class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
							onclick={onretryprivate}
						>
							{$t('list.privateRetry')}
						</button>
					{/if}
				</div>
			{:else if privateState === 'loading' || privateState === 'idle'}
				<p class="text-xs text-on-surface-variant">{$t('list.privateDecrypting')}</p>
			{:else if privateState === 'notLoggedIn'}
				<p class="text-xs text-on-surface-variant">{$t('list.privateLoginRequired')}</p>
			{:else if privateState === 'notOwner'}
				<p class="text-xs text-on-surface-variant">{$t('list.privateNotOwner')}</p>
			{:else}
				<p class="text-xs text-on-surface-variant">{$t('tagEdit.moveUnavailable')}</p>
			{/if}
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
