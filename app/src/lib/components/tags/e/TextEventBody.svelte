<script lang="ts">
	import type { Event as NostrEvent } from 'nostr-tools';
	import NostrContent from '#lib/components/nostr/NostrContent.svelte';

	let { event }: { event: NostrEvent } = $props();
</script>

<NostrContent content={event.content} tags={event.tags} />
