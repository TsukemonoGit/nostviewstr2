<!-- src/lib/components/tags/TTagCard.svelte -->
<script lang="ts">
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';

	let { tag }: { tag: string[] } = $props();

	const hashtag = $derived(tag[1] ?? '');
	// 参照元NostViewstrと同じくlumilumiのハッシュタグ検索へ飛ばす
	const url = $derived(`https://lumilumi.app/search?k=1&t=${encodeURIComponent(hashtag)}`);
</script>

<TagCardLayout>
	{#snippet header()}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- 外部URLはresolve対象外 -->
		<a
			href={url}
			target="_blank"
			rel="external noreferrer"
			class="min-w-0 flex-1 truncate text-primary underline"
		>
			#{hashtag}
		</a>
	{/snippet}
</TagCardLayout>
