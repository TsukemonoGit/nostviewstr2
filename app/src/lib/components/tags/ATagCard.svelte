<!-- src/lib/components/tags/ATagCard.svelte -->
<script lang="ts">
	import { parseReplaceableAddress } from 'applesauce-core/helpers';
	import { t } from '@konemono/svelte5-i18n';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	// eventLoader登録のため
	import '#lib/nostr/rx-nostr.ts';
	import UserSummary from '#lib/components/user/UserSummary.svelte';
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';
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
</script>

<TagCardLayout>
	{#snippet header()}
		{#if $event$}
			<UserSummary pubkey={$event$.pubkey} {relay} {onmenuaction} />
		{:else}
			<p class="min-w-0 flex-1 truncate text-sm text-on-surface-variant">
				{$t('tagCard.eventNotFound')}{address}
			</p>
		{/if}
	{/snippet}

	{#if $event$}
		<p class="text-xs text-on-surface-variant">kind {$event$.kind}</p>
		<p>{$event$.content}</p>
	{/if}

	{#snippet detail()}
		<p class="text-xs break-all text-on-surface-variant">address: {address}</p>
		{#if relay}<p class="text-xs break-all text-on-surface-variant">relay: {relay}</p>{/if}
		<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
	{/snippet}
</TagCardLayout>
