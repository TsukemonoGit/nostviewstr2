<script lang="ts">
	import TagCard from './TagCard.svelte';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';

	let {
		tag,
		onmenuaction,
		placeholderHeight,
		onheight
	}: {
		tag: string[];
		onmenuaction?: (action: TagMenuAction, returnTo: HTMLElement | null) => void;
		placeholderHeight?: number;
		onheight?: (height: number) => void;
	} = $props();

	let container = $state<HTMLDivElement>();
	let visibleTag = $state<string | null>(null);
	let cardHeight = $state(0);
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

	$effect(() => {
		if (needsFetch && visibleTag === tagKey && cardHeight > 0) onheight?.(cardHeight);
	});
</script>

<div bind:this={container} bind:clientHeight={cardHeight}>
	{#if !needsFetch || visibleTag === tagKey}
		<TagCard {tag} {onmenuaction} />
	{:else}
		<p
			class="min-h-10 truncate text-sm text-on-surface-variant"
			style:min-height={placeholderHeight ? `${placeholderHeight}px` : undefined}
		>
			{tag[0]}: {tag[1]}
		</p>
	{/if}
</div>
