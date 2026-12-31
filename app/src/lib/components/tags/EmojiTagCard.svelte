<!-- src/lib/components/tags/EmojiTagCard.svelte -->
<script lang="ts">
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';

	let { tag }: { tag: string[] } = $props();

	const shortcode = $derived(tag[1] ?? '');
	const imageUrl = $derived(tag[2] ?? '');
</script>

<TagCardLayout>
	{#snippet header()}
		<span class="flex min-w-0 flex-1 items-center gap-3">
			{#if imageUrl}
				<img src={imageUrl} alt={shortcode} class="h-10 w-10 shrink-0 object-contain" />
			{/if}
			<span class="min-w-0 flex-1 truncate font-semibold">:{shortcode}:</span>
		</span>
	{/snippet}
	{#if imageUrl}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- 外部URLはresolve対象外 -->
		<a
			href={imageUrl}
			target="_blank"
			rel="external noreferrer"
			class="break-all text-primary underline"
		>
			{imageUrl}
		</a>
	{/if}
	{#snippet detail()}
		<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
	{/snippet}
</TagCardLayout>
