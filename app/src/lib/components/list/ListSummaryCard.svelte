<!-- src/lib/components/list/ListSummaryCard.svelte -->
<script lang="ts">
	import { getReplaceableIdentifier, getTagValue } from 'applesauce-core/helpers';
	import type { Event as NostrEvent } from 'nostr-tools';

	let { list, href }: { list: NostrEvent; href?: string } = $props();

	const identifier = $derived(getReplaceableIdentifier(list));
	const title = $derived(getTagValue(list, 'title'));
	const description = $derived(getTagValue(list, 'description'));
	const picture = $derived(getTagValue(list, 'image'));
</script>

<article class="rounded-lg border border-neutral-300 p-3 dark:border-neutral-700">
	<div class="flex items-start gap-3">
		{#if picture}
			<img src={picture} alt="" class="h-12 w-12 shrink-0 rounded object-cover" />
		{/if}
		<div class="min-w-0 flex-1">
			<p class="truncate font-semibold">
				{#if href}
					<a {href} class="hover:underline">{title || identifier || `kind ${list.kind}`}</a>
				{:else}
					{title || identifier || `kind ${list.kind}`}
				{/if}
			</p>
			{#if description}
				<p class="line-clamp-2 text-sm text-neutral-500">{description}</p>
			{/if}
			<p class="truncate text-xs text-neutral-500">
				{#if identifier}identifier: {identifier} · {/if}
				タグ{list.tags.length}件 ·
				{new Date(list.created_at * 1000).toLocaleString('ja-JP')}
			</p>
		</div>
	</div>
</article>
