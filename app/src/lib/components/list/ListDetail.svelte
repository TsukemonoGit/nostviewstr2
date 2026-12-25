<!-- src/lib/components/list/ListDetail.svelte -->
<script lang="ts">
	import { getReplaceableIdentifier, getTagValue } from 'applesauce-core/helpers';
	import type { Event as NostrEvent } from 'nostr-tools';
	import TagCard from '#lib/components/tags/TagCard.svelte';

	let { list }: { list: NostrEvent } = $props();

	const identifier = $derived(getReplaceableIdentifier(list));
	const title = $derived(getTagValue(list, 'title'));
	const description = $derived(getTagValue(list, 'description'));
	const picture = $derived(getTagValue(list, 'image'));
</script>

<section>
	<header class="flex items-start gap-3">
		{#if picture}
			<img src={picture} alt="" class="h-16 w-16 shrink-0 rounded object-cover" />
		{/if}
		<div class="min-w-0">
			<h2 class="truncate text-xl font-bold">
				{title || identifier || `kind ${list.kind}`}
			</h2>
			{#if description}<p class="whitespace-pre-wrap text-sm">{description}</p>{/if}
			<p class="text-xs text-neutral-500">
				kind {list.kind}
				{#if identifier}· identifier: {identifier}{/if}
				· タグ{list.tags.length}件 ·
				{new Date(list.created_at * 1000).toLocaleString('ja-JP')}
			</p>
			<p class="break-all text-xs text-neutral-500">event id: {list.id}</p>
		</div>
	</header>

	<ul class="mt-4 space-y-2">
		{#each list.tags as tag, i (i)}
			<li>
				<TagCard {tag} listKind={list.kind} />
			</li>
		{/each}
	</ul>

	{#if list.content}
		<h3 class="mt-4 font-semibold">content</h3>
		<pre class="overflow-x-auto whitespace-pre-wrap break-all text-sm">{list.content}</pre>
	{/if}
</section>
