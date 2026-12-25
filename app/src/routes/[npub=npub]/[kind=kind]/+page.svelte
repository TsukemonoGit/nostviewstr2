<!-- src/routes/[npub=npub]/[kind=kind]/+page.svelte -->
<script lang="ts">
	import { getReplaceableIdentifier, getTagValue } from 'applesauce-core/helpers';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const filter = $derived({ authors: [data.pubkey], kinds: [data.kind] });

	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));
</script>

<h1>kind</h1>
<p>pubkey: {data.pubkey}</p>
<p>relays: {data.relays.join(', ')}</p>
<p>kind: {data.kind}</p>

{#if $lists$ === undefined}
	<p>読み込み中…</p>
{:else if $lists$.length === 0}
	<p>まだ何も届いてない</p>
{:else}
	<p>{$lists$.length}件</p>
	<ul>
		{#each $lists$ as list (list.id)}
			{const identifier = $derived(getReplaceableIdentifier(list))}
			{const title = $derived(getTagValue(list, 'title'))}
			<li>
				{#if identifier}
					<a href="./{data.kind}/{encodeURIComponent(identifier)}">
						{title ?? identifier}
					</a>
					{#if title}
						<span>({identifier})</span>
					{/if}
				{:else}
					{title ?? `kind ${list.kind}`}
				{/if}
				<span>タグ{list.tags.length}件</span>
			</li>
		{/each}
	</ul>
{/if}