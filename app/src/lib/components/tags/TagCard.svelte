<!-- src/lib/components/tags/TagCard.svelte -->
<script lang="ts">
	import ATagCard from '#lib/components/tags/ATagCard.svelte';
	import EmojiTagCard from '#lib/components/tags/EmojiTagCard.svelte';
	import ETagCard from '#lib/components/tags/ETagCard.svelte';
	import GroupTagCard from '#lib/components/tags/GroupTagCard.svelte';
	import PTagCard from '#lib/components/tags/PTagCard.svelte';
	import RawTagCard from '#lib/components/tags/RawTagCard.svelte';
	import RelayTagCard from '#lib/components/tags/RelayTagCard.svelte';
	import ServerTagCard from '#lib/components/tags/ServerTagCard.svelte';
	import TTagCard from '#lib/components/tags/TTagCard.svelte';
	import WordTagCard from '#lib/components/tags/WordTagCard.svelte';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';

	// listKindは'r'タグの解釈（リレーかURLか）などで使う
	let {
		tag,
		listKind,
		onmenuaction
	}: {
		tag: string[];
		listKind?: number;
		onmenuaction?: (action: TagMenuAction, returnTo: HTMLElement | null) => void;
	} = $props();
</script>

{#if tag[0] === 'p'}
	<PTagCard {tag} {onmenuaction} />
{:else if tag[0] === 'e'}
	<ETagCard {tag} {onmenuaction} />
{:else if tag[0] === 'a'}
	<ATagCard {tag} {onmenuaction} />
{:else if tag[0] === 't'}
	<TTagCard {tag} />
{:else if tag[0] === 'word'}
	<WordTagCard {tag} />
{:else if tag[0] === 'relay' || tag[0] === 'r'}
	<RelayTagCard {tag} {listKind} />
{:else if tag[0] === 'group'}
	<GroupTagCard {tag} />
{:else if tag[0] === 'emoji'}
	<EmojiTagCard {tag} />
{:else if tag[0] === 'server'}
	<ServerTagCard {tag} />
{:else}
	<RawTagCard {tag} />
{/if}
