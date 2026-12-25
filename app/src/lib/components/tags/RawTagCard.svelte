<!-- src/lib/components/tags/RawTagCard.svelte -->
<script lang="ts">
	let { tag }: { tag: string[] } = $props();
</script>

<code class="block break-all rounded bg-neutral-100 px-2 py-1 text-sm dark:bg-neutral-900">
	{tag.join(' / ')}
</code>
