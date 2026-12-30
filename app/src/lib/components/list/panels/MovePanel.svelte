<!-- src/lib/components/list/panels/MovePanel.svelte -->
<!-- 移動の行き先選択。位置変更・公開/プライベート・別リストを
     ユーザーから見て1つの「移動」としてここにまとめる。
     単体でも複数選択でも同じパネルを使う。レイアウト調整はここ -->
<script lang="ts">
	import { getReplaceableIdentifier, getTagValue } from 'applesauce-core/helpers';
	import type { Event as NostrEvent } from 'nostr-tools';
	import { SvelteMap } from 'svelte/reactivity';
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';
	import { toast } from '#lib/components/ui/toast.svelte.ts';
	import type { MoveToListResult, PrivateState } from '#lib/components/list/listEditor.svelte.ts';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';

	let {
		side,
		count,
		canMoveToSide,
		privateState,
		privateError = null,
		moveInProgress = false,
		kind,
		pubkey,
		identifier,
		returnTo,
		onclose,
		onreorder,
		onmovetoside,
		onretryprivate,
		onmovetolist
	}: {
		side: 'public' | 'private';
		count: number;
		canMoveToSide: boolean;
		// 未指定なら従来の「未復号」表示にする
		privateState?: PrivateState;
		privateError?: string | null;
		// 移動中はパネルを開き直しても操作を止める
		moveInProgress?: boolean;
		// 移動先候補として、同じ作者・同じkindの別リストを読む
		kind: number;
		pubkey: string;
		identifier: string;
		returnTo: HTMLElement | null;
		onclose: () => void;
		onreorder: () => void;
		onmovetoside: () => void;
		onretryprivate?: () => void;
		onmovetolist: (target: NostrEvent) => Promise<MoveToListResult>;
	} = $props();

	const title = $derived(count > 1 ? $t('move.titleCount', { count }) : $t('move.title'));
	const reorderLabel = $derived(
		count > 1 ? $t('move.reorderMulti', { count }) : $t('move.reorder')
	);

	const filter = $derived({ authors: [pubkey], kinds: [kind] });
	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});
	const lists$ = $derived(eventStore.timeline([filter]));
	// 現在のリストを除き、identifierごとに最新だけを移動先候補にする
	const otherLists = $derived.by(() => {
		const byIdentifier = new SvelteMap<string, NostrEvent>();
		for (const list of $lists$ ?? []) {
			const id = getReplaceableIdentifier(list) ?? '';
			if (id === identifier) continue;
			const current = byIdentifier.get(id);
			if (!current || list.created_at > current.created_at) byIdentifier.set(id, list);
		}
		return [...byIdentifier.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([id, list]) => ({
				identifier: id,
				list,
				label: getTagValue(list, 'title') || id || `kind ${list.kind}`
			}));
	});

	let moving = $state(false);

	async function moveTo(target: NostrEvent, label: string) {
		if (moving) return;
		moving = true;
		try {
			const result = await onmovetolist(target);
			if (result === 'moved') {
				toast.success($t('move.moved', { title: label }), {
					id: 'list-move-to-list',
					position: 'bottom-center'
				});
			} else if (result === 'sourceFailed') {
				toast.warning($t('move.sourceFailed', { title: label }), {
					id: 'list-move-to-list',
					position: 'bottom-center',
					closeButton: true,
					duration: 8000
				});
			}
		} catch (error) {
			toast.error($t('move.moveFailed'), {
				id: 'list-move-to-list',
				position: 'bottom-center',
				description: error instanceof Error ? error.message : undefined,
				closeButton: true
			});
		} finally {
			moving = false;
		}
	}
</script>

<SidePanel label={title} {returnTo} {onclose}>
	<PanelHeader {title} {onclose} />

	<div class="mt-3 space-y-2">
		<button
			type="button"
			class="btn-option"
			disabled={moving || moveInProgress}
			onclick={onreorder}
		>
			{reorderLabel}
		</button>
		<button
			type="button"
			class="btn-option"
			disabled={!canMoveToSide || moving || moveInProgress}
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
						<button type="button" class="btn-compact" onclick={onretryprivate}>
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
		{#if otherLists.length > 0}
			<div class="space-y-2 border-t border-outline-variant pt-2">
				<p class="text-xs text-on-surface-variant">{$t('move.toAnotherList')}</p>
				{#each otherLists as item (item.identifier)}
					<button
						type="button"
						class="btn-option"
						disabled={moving || moveInProgress}
						onclick={() => void moveTo(item.list, item.label)}
					>
						{item.label}
					</button>
				{/each}
			</div>
		{:else}
			<button type="button" class="btn-option" disabled>
				{$t('move.noOtherLists')}
			</button>
		{/if}
	</div>
</SidePanel>
