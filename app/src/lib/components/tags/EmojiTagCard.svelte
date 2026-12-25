<!-- src/lib/components/tags/EmojiTagCard.svelte -->
<!-- atode -->
<script lang="ts">
	let { tag }: { tag: string[] } = $props();
</script>

<div>
	{tag.join(' / ')}
</div>
