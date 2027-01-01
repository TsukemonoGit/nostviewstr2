<script lang="ts">
	import TagCard from './TagCard.svelte';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';

	let {
		tag,
		onmenuaction
	}: {
		tag: string[];
		onmenuaction?: (action: TagMenuAction, returnTo: HTMLElement | null) => void;
	} = $props();

	let container = $state<HTMLDivElement>();
	let visibleTag = $state<string | null>(null);
	const needsFetch = $derived(['p', 'e', 'a'].includes(tag[0]));
	const tagKey = $derived(JSON.stringify(tag));

	$effect(() => {
		const node = container;
		const key = tagKey;
		if (!node || !needsFetch) return;

		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				visibleTag = key;
				observer.disconnect();
			}
		});
		observer.observe(node);
		return () => observer.disconnect();
	});
</script>

<div bind:this={container}>
	{#if !needsFetch || visibleTag === tagKey}
		<TagCard {tag} {onmenuaction} />
	{:else}
		<p class="min-h-10 truncate text-sm text-on-surface-variant">{tag[0]}: {tag[1]}</p>
	{/if}
</div>
