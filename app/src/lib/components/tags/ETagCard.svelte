<!-- src/lib/components/tags/ETagCard.svelte -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	// eventLoader登録のため
	import '#lib/nostr/rx-nostr.ts';
	import UserSummary from '#lib/components/user/UserSummary.svelte';
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';
	import EventBody from '#lib/components/tags/e/EventBody.svelte';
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
</script>

<TagCardLayout>
	{#snippet header()}
		{#if $event$}
			<UserSummary pubkey={$event$.pubkey} {relay} {onmenuaction} />
			<p class="text-right text-xs text-on-surface-variant">kind {$event$.kind}</p>
		{:else}
			<p class="min-w-0 flex-1 self-baseline truncate text-sm text-on-surface-variant">
				{$t('tagCard.eventNotFound')}{id}
			</p>
		{/if}
	{/snippet}

	{#if $event$}
		<EventBody event={$event$} />
	{/if}
</TagCardLayout>
