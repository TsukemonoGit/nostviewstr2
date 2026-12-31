<!-- src/lib/components/tags/TagCardLayout.svelte -->
<!-- タグカード共通の形：上の行（header）＋本文（children）＋展開エリア（detail）。
     kindによらず同じ形なのでここに寄せる。本文の折り返しもここで持つ。
     画像など文字でないものが入っても、折り返し指定は文字にしか効かない -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '@konemono/svelte5-i18n';

	let {
		header,
		children,
		detail,
		mainClass = 'text-body',
		detailClass = 'text-body'
	}: {
		header: Snippet;
		children?: Snippet;
		detail?: Snippet;
		// 本文（children）の文字まわり。デフォルトはtext-body、呼び出し側で上書きできる
		mainClass?: string;
		// 展開エリア（detail）の文字まわり。同上
		detailClass?: string;
	} = $props();

	let expanded = $state(false);
</script>

<article
	class="rounded-xl border border-outline-variant/70 bg-surface p-3 shadow-xs transition hover:border-outline-variant hover:shadow-sm"
>
	<div class="flex items-center gap-3">
		{@render header()}
		{#if detail}
			<button
				type="button"
				class="shrink-0 rounded-full border border-outline-variant/70 bg-surface px-2.5 py-1 text-xs text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface"
				aria-expanded={expanded}
				onclick={() => (expanded = !expanded)}
			>
				{expanded ? $t('tagCard.collapse') : $t('tagCard.expand')}
			</button>
		{/if}
	</div>

	{#if children}
		<div class="mt-2.5 text-sm {mainClass}">
			{@render children()}
		</div>
	{/if}

	{#if expanded && detail}
		<div class="mt-3 space-y-1 rounded-lg bg-surface-container-low p-3 text-sm {detailClass}">
			{@render detail()}
		</div>
	{/if}
</article>
