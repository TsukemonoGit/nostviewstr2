<!-- src/lib/components/tags/RawTagCard.svelte -->
<script lang="ts">
	let { tag }: { tag: string[] } = $props();
</script>

<code class="block rounded bg-surface-container px-2 py-1 text-sm break-all text-on-surface">
	{tag.join(' / ')}
</code>
