<!-- src/lib/components/tags/RelayTagCard.svelte -->
<!-- atode -->
<script lang="ts">
	let { tag, listKind }: { tag: string[]; listKind?: number } = $props();
</script>

<div>
	{tag.join(' / ')}
</div>
