<!-- src/lib/components/tags/TagCardLayout.svelte -->
<!-- タグカード共通の形：上の行（header）＋本文（children）＋展開エリア（detail）。
     kindによらず同じ形なのでここに寄せる。本文の折り返しもここで持つ。
     画像など文字でないものが入っても、折り返し指定は文字にしか効かない -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		header,
		children,
		mainClass = 'text-body'
	}: {
		header: Snippet;
		children?: Snippet;
		// 本文（children）の文字まわり。デフォルトはtext-body、呼び出し側で上書きできる
		mainClass?: string;
	} = $props();
</script>

<article>
	<div class="flex items-center gap-3">
		{@render header()}
	</div>

	{#if children}
		<div class="mt-2 text-sm {mainClass}">
			{@render children()}
		</div>
	{/if}
</article>
