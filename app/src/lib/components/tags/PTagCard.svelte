<!-- src/lib/components/tags/PTagCard.svelte -->
<script lang="ts">
	import { getDisplayName, getProfilePicture } from 'applesauce-core/helpers';
	import { resolve } from '$app/paths';
	import { nip19 } from 'nostr-tools';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	// eventLoader登録のため
	import '#lib/nostr/rx-nostr.ts';

	let { tag }: { tag: string[] } = $props();

	const pubkey = $derived(tag[1] ?? '');
	const relay = $derived(tag[2] || undefined);
	const petname = $derived(tag[3] || undefined);

	// kind 0がEventStoreに無ければeventLoaderがbackwardで取りに行く
	const profile$ = $derived(eventStore.profile({ pubkey, relays: relay ? [relay] : undefined }));
	const npub = $derived(pubkey ? nip19.npubEncode(pubkey) : '');
	const name = $derived(getDisplayName($profile$));
	const picture = $derived(getProfilePicture($profile$));

	let expanded = $state(false);
</script>

<article class="rounded-lg border border-outline-variant bg-surface p-3">
	<div class="flex items-center gap-3">
		{#if picture}
			<img src={picture} alt="" class="h-10 w-10 shrink-0 rounded-full object-cover" />
		{:else}
			<div
				class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant"
			>
				?
			</div>
		{/if}
		<div class="min-w-0 flex-1">
			<p class="truncate font-semibold">
				<a href={resolve('/[npub=npub]', { npub })} class="hover:underline">
					{name ?? '（プロフィール未取得）'}
				</a>
				{#if petname}<span class="ml-2 text-xs font-normal text-on-surface-variant">
						{petname}
					</span>{/if}
			</p>
			<p class="truncate text-xs text-on-surface-variant">
				{$profile$?.nip05 ?? `${npub.slice(0, 16)}…`}
			</p>
		</div>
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
