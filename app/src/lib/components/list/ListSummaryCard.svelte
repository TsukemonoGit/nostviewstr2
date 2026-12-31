<!-- src/lib/components/list/ListSummaryCard.svelte -->
<script lang="ts">
	import { getReplaceableIdentifier, getTagValue } from 'applesauce-core/helpers';
	import { t } from '@konemono/svelte5-i18n';
	import type { Event as NostrEvent } from 'nostr-tools';
	import { isMetadataTag } from '#lib/list/draft.svelte.ts';

	let {
		list,
		href,
		selected = false
	}: { list: NostrEvent; href?: string; selected?: boolean } = $props();

	const identifier = $derived(getReplaceableIdentifier(list));
	const title = $derived(getTagValue(list, 'title'));
	const description = $derived(getTagValue(list, 'description'));
	const picture = $derived(getTagValue(list, 'image'));
	// ヘッダー行きのメタ情報タグは数えない（詳細画面の件数と揃える）
	const tagCount = $derived(list.tags.filter((tag) => !isMetadataTag(tag[0])).length);
</script>

<article
	class="rounded-xl border p-3.5 transition {selected
		? 'border-primary bg-primary-container/40 ring-2 ring-primary/20'
		: 'border-outline-variant/70 bg-surface hover:border-outline hover:shadow-sm'}"
>
	<div class="flex items-start gap-3">
		{#if picture}
			<img src={picture} alt="" class="h-12 w-12 shrink-0 rounded-xl object-cover" />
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
			<div class="mt-2 flex flex-wrap items-center gap-1 text-xs text-on-surface-variant">
				{#if identifier}
					<span class="max-w-full truncate rounded-full bg-surface-container px-2 py-0.5">
						{identifier}
					</span>
				{/if}
				<span class="rounded-full bg-surface-container px-2 py-0.5">
					{$t('list.tagCount', { count: tagCount })}
				</span>
				<span class="px-0.5">{new Date(list.created_at * 1000).toLocaleString('ja-JP')}</span>
			</div>
		</div>
	</div>
</article>
