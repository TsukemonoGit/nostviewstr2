<!-- src/lib/components/user/UserSummary.svelte -->
<!-- アイコン＋名前＋nip05/npubの行。pubkeyを渡すだけでkind 0を取得して表示する。
     pタグカード、eタグカードの作者表示、リストヘッダーの作者表示で共通に使う想定 -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getDisplayName, getProfilePicture } from 'applesauce-core/helpers';
	import { resolve } from '$app/paths';
	import { nip19 } from 'nostr-tools';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	// eventLoader登録のため
	import '#lib/nostr/rx-nostr.ts';

	let {
		pubkey,
		relay,
		children
	}: { pubkey: string; relay?: string; children?: Snippet } = $props();

	// kind 0がEventStoreに無ければeventLoaderがbackwardで取りに行く
	const profile$ = $derived(eventStore.profile({ pubkey, relays: relay ? [relay] : undefined }));
	const npub = $derived(pubkey ? nip19.npubEncode(pubkey) : '');
	const name = $derived(getDisplayName($profile$));
	const picture = $derived(getProfilePicture($profile$));
</script>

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
		{@render children?.()}
	</p>
	<p class="truncate text-xs text-on-surface-variant">
		{$profile$?.nip05 ?? `${npub.slice(0, 16)}…`}
	</p>
</div>
