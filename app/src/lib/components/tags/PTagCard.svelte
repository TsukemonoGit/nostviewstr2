<!-- src/lib/components/tags/PTagCard.svelte -->
<script lang="ts">
	import UserSummary from '#lib/components/user/UserSummary.svelte';
	import { nip19 } from 'nostr-tools';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	// eventLoader登録のため
	import '#lib/nostr/rx-nostr.ts';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';

	let {
		tag,
		onmenuaction
	}: {
		tag: string[];
		onmenuaction?: (action: TagMenuAction, returnTo: HTMLElement | null) => void;
	} = $props();

	const pubkey = $derived(tag[1] ?? '');
	const relay = $derived(tag[2] || undefined);
	const petname = $derived(tag[3] || undefined);

	// kind 0がEventStoreに無ければeventLoaderがbackwardで取りに行く
	const profile$ = $derived(eventStore.profile({ pubkey, relays: relay ? [relay] : undefined }));
	const npub = $derived(pubkey ? nip19.npubEncode(pubkey) : '');

	let expanded = $state(false);
</script>

<article class="rounded-lg border border-outline-variant bg-surface p-3">
	<div class="flex items-center gap-3">
		<UserSummary {pubkey} {relay} {onmenuaction}>
			{#if petname}<span class="ml-2 text-xs font-normal text-on-surface-variant">
					{petname}
				</span>{/if}
		</UserSummary>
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
			{#if $profile$?.about}<p class="whitespace-pre-wrap">{$profile$.about}</p>{/if}
			{#if $profile$?.website}
				<p>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- 外部URLはresolve対象外 -->
					<a href={$profile$.website} class="break-all text-primary underline">
						{$profile$.website}
					</a>
				</p>
			{/if}
			{#if $profile$?.lud16}<p>⚡ {$profile$.lud16}</p>{/if}
			<p class="text-xs break-all text-on-surface-variant">npub: {npub}</p>
			<p class="text-xs break-all text-on-surface-variant">pubkey: {pubkey}</p>
			{#if relay}<p class="text-xs break-all text-on-surface-variant">relay: {relay}</p>{/if}
			<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
		</div>
	{/if}
</article>
