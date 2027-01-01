<!-- src/lib/components/list/ListSummaryCard.svelte -->
<script lang="ts">
	import { getReplaceableIdentifier, getTagValue } from 'applesauce-core/helpers';
	import { locale, t } from '@konemono/svelte5-i18n';
	import type { Event as NostrEvent } from 'nostr-tools';
	import { isMetadataTag } from '#lib/list/draft.svelte.ts';
	import { formatCreatedAt } from '#lib/nostr/time.ts';

	let { list, href }: { list: NostrEvent; href?: string } = $props();

	const identifier = $derived(getReplaceableIdentifier(list));
	const title = $derived(getTagValue(list, 'title'));
	const description = $derived(getTagValue(list, 'description'));
	const picture = $derived(getTagValue(list, 'image'));
	// ヘッダー行きのメタ情報タグは数えない（詳細画面の件数と揃える）
	const tagCount = $derived(list.tags.filter((tag) => !isMetadataTag(tag[0])).length);
</script>

<article class="rounded-lg border border-outline-variant bg-surface p-3">
	<div class="flex items-start gap-3">
		{#if picture}
			<img src={picture} alt="" class="h-12 w-12 shrink-0 rounded object-cover" />
		{/if}
		<div class="min-w-0 flex-1">
			<p class="truncate font-semibold">
				{#if href}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- 呼び出し側でルートに基づいて組み立てたhrefを受け取る -->
					<a {href} class="hover:underline">{title || identifier || `kind ${list.kind}`}</a>
				{:else}
					{title || identifier || `kind ${list.kind}`}
				{/if}
			</p>
			{#if description}
				<p class="line-clamp-2 text-sm text-on-surface-variant">{description}</p>
			{/if}
			<p class="truncate text-xs text-on-surface-variant">
				{#if identifier}id: {identifier} ·
				{/if}
				{$t('list.tagCount', { count: tagCount })} ·
				{formatCreatedAt(list.created_at, $locale)}
			</p>
		</div>
	</div>
</article>
