<!-- src/lib/components/list/ListHeader.svelte -->
<!-- リストのヘッダー表示。レイアウト調整はここ -->
<script lang="ts">
	import type { ListDraft } from '#lib/list/draft.svelte.ts';
	let { draft }: { draft: ListDraft } = $props();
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
			<p class="text-sm whitespace-pre-wrap">{draft.description}</p>
		{/if}
		<p class="text-xs text-on-surface-variant">
			kind {draft.kind}
			{#if draft.identifier}· identifier: {draft.identifier}{/if}
			· タグ{draft.publicTags.length}件
		</p>
	</div>
</header>
