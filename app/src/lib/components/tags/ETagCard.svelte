<!-- src/lib/components/tags/ETagCard.svelte -->
<script lang="ts">
	import { eventStore } from '#lib/nostr/eventStore.ts';
	// eventLoader登録のため
	import '#lib/nostr/rx-nostr.ts';
	import UserSummary from '#lib/components/user/UserSummary.svelte';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';

	let {
		tag,
		onmenuaction
	}: {
		tag: string[];
		onmenuaction?: (action: TagMenuAction, returnTo: HTMLElement | null) => void;
	} = $props();

	const id = $derived(tag[1] ?? '');
	const relay = $derived(tag[2] || undefined);

	// イベントがEventStoreに無ければeventLoaderがbackwardで取りに行く
	const event$ = $derived(eventStore.event({ id, relays: relay ? [relay] : undefined }));

	let expanded = $state(false);
</script>

<article class="rounded-lg border border-outline-variant bg-surface p-3">
	{#if $event$}
		<div class="flex items-center gap-3">
			<UserSummary pubkey={$event$.pubkey} {relay} {onmenuaction} />
			<button
				type="button"
				class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface hover:bg-surface-container"
				onclick={() => (expanded = !expanded)}
			>
				{expanded ? '閉じる' : '開く'}
			</button>
		</div>

		<!-- kindごとの表示。対応してないkindはとりあえずcontentをそのまま出す -->
		{#if $event$.kind === 1}
			<p class="mt-2 text-sm break-all whitespace-pre-wrap">{$event$.content}</p>
		{:else}
			<p class="mt-2 text-xs text-on-surface-variant">kind {$event$.kind}</p>
			<p class="mt-1 text-sm break-all whitespace-pre-wrap">{$event$.content}</p>
		{/if}

		{#if expanded}
			<div class="mt-3 space-y-1 text-sm">
				<p class="text-xs break-all text-on-surface-variant">id: {id}</p>
				{#if relay}<p class="text-xs break-all text-on-surface-variant">relay: {relay}</p>{/if}
				<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
			</div>
		{/if}
	{:else}
		<div class="flex items-center gap-3">
			<p class="min-w-0 flex-1 truncate text-sm text-on-surface-variant">（イベント未取得）{id}</p>
			<button
				type="button"
				class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface hover:bg-surface-container"
				onclick={() => (expanded = !expanded)}
			>
				{expanded ? '閉じる' : '開く'}
			</button>
		</div>
		{#if expanded}
			<div class="mt-3 space-y-1 text-sm">
				<p class="text-xs break-all text-on-surface-variant">id: {id}</p>
				{#if relay}<p class="text-xs break-all text-on-surface-variant">relay: {relay}</p>{/if}
				<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
			</div>
		{/if}
	{/if}
</article>
