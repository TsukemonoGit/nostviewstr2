<!-- src/lib/components/tags/WordTagCard.svelte -->
<script lang="ts">
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';

	let { tag }: { tag: string[] } = $props();

	const word = $derived(tag[1] ?? '');
</script>

<TagCardLayout>
	{#snippet header()}
		<span class="min-w-0 flex-1 truncate">{word}</span>
	{/snippet}
	{#snippet detail()}
		<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
	{/snippet}
</TagCardLayout>
