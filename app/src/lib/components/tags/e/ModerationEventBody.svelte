<script lang="ts">
	import type { Event as NostrEvent } from 'nostr-tools';

	let { event }: { event: NostrEvent } = $props();
</script>

{event.kind}
{event.content}
