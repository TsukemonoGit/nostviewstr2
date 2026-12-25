<!-- src/routes/[naddr=naddr]/+page.svelte -->
<script lang="ts">
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward, watchRelayList } from '#lib/nostr/rx-nostr.ts';
	import { testRelays } from '#lib/vitest-examples/constants.ts';
	import { getTagValue } from 'applesauce-core/helpers';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// [npub]配下ではないので、kind 10002の監視もここで始める
	$effect(() => watchRelayList(data.address.pubkey, testRelays));

	const filter = $derived({
		authors: [data.address.pubkey],
		kinds: [data.address.kind],
		// identifierが空（kind 10002など）なら#dを付けない
		...(data.address.identifier ? { '#d': [data.address.identifier] } : {})
	});

	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));
	// naddrが指すのは1件だけなので、identifierページと同じく先頭を取る
	const list = $derived($lists$?.[0]);
	const title = $derived(list ? getTagValue(list, 'title') : undefined);
</script>

<h1>naddr</h1>
<p>pubkey: {data.address.pubkey}</p>
<p>kind: {data.address.kind}</p>
<p>identifier: {data.address.identifier || '(なし)'}</p>
<p>relays: {data.address.relays?.join(', ') ?? '-'}</p>

{#if !list}
	<p>まだ届いていない</p>
{:else}
	<h2>{title || data.address.identifier || `kind ${list.kind}`}</h2>
	<p>event id: <code>{list.id}</code></p>
	<p>created_at: {list.created_at}</p>
	<p>タグ{list.tags.length}件</p>
	<ul>
		{#each list.tags as tag}
			<li><code>{tag.join(' / ')}</code></li>
		{/each}
	</ul>
	{#if list.content}
		<pre>{list.content}</pre>
	{/if}
{/if}