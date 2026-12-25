<!-- src/routes/[npub=npub]/[kind=kind]/[identifier=identifier]/+page.svelte -->
<script lang="ts">
	import { getTagValue } from 'applesauce-core/helpers';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const filter = $derived({
		authors: [data.pubkey],
		kinds: [data.kind],
		'#d': [data.identifier]
	});

	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));
	// リストでかえってくるけどいっこしかないからあれをそうする処理
	const list = $derived($lists$?.[0]);
	const title = $derived(list ? getTagValue(list, 'title') : undefined);
</script>

<h1>identifier</h1>
<p>pubkey: {data.pubkey}</p>
<p>relays: {data.relays.join(', ')}</p>
<p>kind: {data.kind}</p>
<p>identifier: {data.identifier}</p>

{#if list === undefined}
	<p>まだ届いてない</p>
{:else}
	<h2>{title ?? data.identifier}</h2>
	<p>event id: {list.id}</p>
	<p>created_at: {list.created_at}</p>

	<h3>タグ {list.tags.length}件</h3>
	<ul>
		{#each list.tags as tag, i (i)}
			<li><code>{tag.join(' / ')}</code></li>
		{/each}
	</ul>

	{#if list.content}
		<h3>content</h3>
		<pre>{list.content}</pre>
	{/if}
{/if}