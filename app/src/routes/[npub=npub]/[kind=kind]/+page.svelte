<!-- src/routes/[npub=npub]/[kind=kind]/+page.svelte -->
<script lang="ts">
	import { getReplaceableIdentifier } from 'applesauce-core/helpers';
	import ListSummaryCard from '#lib/components/list/ListSummaryCard.svelte';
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
	<ul class="space-y-2">
		{#each $lists$ as list (list.id)}
			{const identifier = $derived(getReplaceableIdentifier(list))}
			<li>
				<ListSummaryCard
					{list}
					href={identifier
						? `./${data.kind}/${encodeURIComponent(identifier)}`
						: undefined}
				/>
			</li>
		{/each}
	</ul>
{/if}