<!-- src/lib/components/tags/ATagCard.svelte -->
<script lang="ts">
	import { parseReplaceableAddress } from 'applesauce-core/helpers';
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

	// "kind:pubkey:identifier"
	const address = $derived(tag[1] ?? '');
	const relay = $derived(tag[2] || undefined);
	const pointer = $derived(parseReplaceableAddress(address));

	// イベントがEventStoreに無ければeventLoaderがbackwardで取りに行く
	const event$ = $derived(
		pointer ? eventStore.event({ ...pointer, relays: relay ? [relay] : undefined }) : undefined
	);

	let expanded = $state(false);
</script>

<article class="rounded-lg border border-outline-variant bg-surface p-3">
	<div class="flex items-center gap-3">
		{#if $event$}
			<UserSummary pubkey={$event$.pubkey} {relay} {onmenuaction} />
		{:else}
			<p class="min-w-0 flex-1 truncate text-sm text-on-surface-variant">
				（イベント未取得）{address}
			</p>
		{/if}
		<button
			type="button"
			class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface hover:bg-surface-container"
			aria-expanded={expanded}
			onclick={() => (expanded = !expanded)}
		>
			{expanded ? '閉じる' : '開く'}
		</button>
	</div>

	{#if $event$}
		<p class="mt-2 text-xs text-on-surface-variant">kind {$event$.kind}</p>
		<p class="mt-1 text-sm break-all whitespace-pre-wrap">{$event$.content}</p>
	{/if}

	{#if expanded}
		<div class="mt-3 space-y-1 text-sm">
			<p class="text-xs break-all text-on-surface-variant">address: {address}</p>
			{#if relay}<p class="text-xs break-all text-on-surface-variant">relay: {relay}</p>{/if}
			<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
		</div>
	{/if}
</article>
