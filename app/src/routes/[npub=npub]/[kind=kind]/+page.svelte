<!-- src/routes/[npub=npub]/[kind=kind]/+page.svelte -->
<!-- kindページはその場でリストを切り替えて表示する。
     identifierページは共有用URLで、ここからの移動先ではない（旧版と同じ） -->
<script lang="ts">
	import { getReplaceableIdentifier } from 'applesauce-core/helpers';
	import ListDetail from '#lib/components/list/ListDetail.svelte';
	import ListSummaryCard from '#lib/components/list/ListSummaryCard.svelte';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
	import type { PageProps } from './$types';
	import { SvelteMap } from 'svelte/reactivity';

	let { data }: PageProps = $props();

	const filter = $derived({ authors: [data.pubkey], kinds: [data.kind] });

	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));

	// identifierごとに最新だけ残し、identifier順に並べる。
	// identifierが空のもの（10003などreplaceable）も1件として含む
	const lists = $derived.by(() => {
		const byIdentifier = new SvelteMap<string, NonNullable<typeof $lists$>[number]>();
		for (const list of $lists$ ?? []) {
			const identifier = getReplaceableIdentifier(list) ?? '';
			const current = byIdentifier.get(identifier);
			if (!current || list.created_at > current.created_at) byIdentifier.set(identifier, list);
		}
		return [...byIdentifier.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([identifier, list]) => ({ identifier, list }));
	});

	let selected = $state<string | undefined>(undefined);
	const selectedList = $derived(
		lists.find((entry) => entry.identifier === selected)?.list ?? lists[0]?.list
	);
</script>

<h1>kind</h1>
<p>pubkey: {data.pubkey}</p>
<p>relays: {data.relays.join(', ')}</p>
<p>kind: {data.kind}</p>

{#if $lists$ === undefined}
	<p>読み込み中…</p>
{:else if lists.length === 0}
	<p>まだ何も届いてない</p>
{:else}
	<!-- レイアウトはとりあえず。選択欄と詳細を分けてあるので後で並べ替えやすい -->
	<p>{lists.length}件</p>
	<ul class="space-y-2">
		{#each lists as { identifier, list } (identifier)}
			<li>
				<button
					type="button"
					class="w-full text-left"
					aria-pressed={selectedList?.id === list.id}
					onclick={() => (selected = identifier)}
				>
					<ListSummaryCard {list} />
				</button>
			</li>
		{/each}
	</ul>

	{#if selectedList}
		<!-- リストごとに作り直す。未保存の下書きが前のリストに残らないように -->
		{#key selectedList.pubkey + selectedList.kind + (getReplaceableIdentifier(selectedList) ?? '')}
			<ListDetail list={selectedList} />
		{/key}
	{/if}
{/if}
