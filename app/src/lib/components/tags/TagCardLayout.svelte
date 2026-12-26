<!-- src/lib/components/tags/TagCardLayout.svelte -->
<!-- タグカード共通の形：上の行（header）＋本文（children）＋展開エリア（detail）。
     kindによらず同じ形なのでここに寄せる。本文の折り返しもここで持つ。
     画像など文字でないものが入っても、折り返し指定は文字にしか効かない -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		header,
		children,
		detail
	}: { header: Snippet; children?: Snippet; detail?: Snippet } = $props();

	let expanded = $state(false);
</script>

<article class="rounded-lg border border-outline-variant bg-surface p-3">
	<div class="flex items-center gap-3">
		{@render header()}
		{#if detail}
			<button
				type="button"
				class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface hover:bg-surface-container"
				onclick={() => (expanded = !expanded)}
			>
				{expanded ? '閉じる' : '開く'}
			</button>
		{/if}
	</div>

	{#if children}
		<div class="mt-2 text-sm text-body">
			{@render children()}
		</div>
	{/if}

	{#if expanded && detail}
		<div class="mt-3 space-y-1 text-sm text-body">
			{@render detail()}
		</div>
	{/if}
</article>
