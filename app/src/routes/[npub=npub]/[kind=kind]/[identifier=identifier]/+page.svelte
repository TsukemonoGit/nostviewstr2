<!-- src/routes/[npub=npub]/[kind=kind]/[identifier=identifier]/+page.svelte -->
<script lang="ts">
	import ListDetail from '#lib/components/list/ListDetail.svelte';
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
</script>

<h1>identifier</h1>
<p>pubkey: {data.pubkey}</p>
<p>relays: {data.relays.join(', ')}</p>
<p>kind: {data.kind}</p>
<p>identifier: {data.identifier}</p>

{#if list === undefined}
	<p>まだ届いてない</p>
{:else}
	<ListDetail {list} />
{/if}
