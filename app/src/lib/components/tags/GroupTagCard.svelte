<!-- src/lib/components/tags/GroupTagCard.svelte -->
<!-- atode -->
<script lang="ts">
	let { tag }: { tag: string[] } = $props();
</script>

<div>
	{tag.join(' / ')}
</div>
