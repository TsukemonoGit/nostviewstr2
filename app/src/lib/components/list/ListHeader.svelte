<!-- src/lib/components/list/ListHeader.svelte -->
<!-- リストのヘッダー表示。レイアウト調整はここ -->
<script lang="ts">
	import { Pencil } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import type { ListDraft } from '#lib/list/draft.svelte.ts';

	let {
		draft,
		tab,
		onedit
	}: { draft: ListDraft; tab: 'public' | 'private'; onedit: () => void } = $props();

	// 表示中のタブのタグ数。未復号（null）は0件ではなく「？件」にする
	const tagCount = $derived(
		tab === 'public' ? draft.publicTags.length : (draft.privateTags?.length ?? null)
	);
</script>

<header class="flex items-start gap-3">
	{#if draft.image}
		<img src={draft.image} alt="" class="h-16 w-16 shrink-0 rounded object-cover" />
	{/if}
	<div class="min-w-0">
		<h2 class="truncate text-xl font-bold">
			{draft.title || draft.identifier || `kind ${draft.kind}`}
		</h2>
		{#if draft.description}
			<p class="text-sm text-body">{draft.description}</p>
		{/if}
		<p class="text-xs text-on-surface-variant">
			kind {draft.kind}
			{#if draft.identifier}· identifier: {draft.identifier}{/if}
			·
			{#if tagCount === null}
				<span title={$t('list.tagCountUnknownHint')}>{$t('list.tagCountUnknown')}</span>
				<span class="sr-only">{$t('list.tagCountUnknownHint')}</span>
			{:else}
				<span>{$t('list.tagCount', { count: tagCount })}</span>
			{/if}
		</p>
	</div>
	<button
		type="button"
		class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
		aria-label={$t('listEdit.edit')}
		onclick={onedit}
	>
		<Pencil size={14} />
	</button>
</header>
