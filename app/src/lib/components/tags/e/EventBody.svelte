<script lang="ts">
	import type { Event as NostrEvent } from 'nostr-tools';
	import ArticleEventBody from './ArticleEventBody.svelte';
	import CalendarEventBody from './CalendarEventBody.svelte';
	import EncryptedEventBody from './EncryptedEventBody.svelte';
	import FileEventBody from './FileEventBody.svelte';
	import ModerationEventBody from './ModerationEventBody.svelte';
	import OtherEventBody from './OtherEventBody.svelte';
	import ReactionEventBody from './ReactionEventBody.svelte';
	import RepostEventBody from './RepostEventBody.svelte';
	import TextEventBody from './TextEventBody.svelte';
	import ZapEventBody from './ZapEventBody.svelte';

	let { event }: { event: NostrEvent } = $props();
</script>

{#if [1, 42, 1111, 1311].includes(event.kind)}
	<TextEventBody {event} />
{:else if [6, 16].includes(event.kind)}
	<RepostEventBody {event} />
{:else if event.kind === 7}
	<ReactionEventBody {event} />
{:else if event.kind === 30023}
	<ArticleEventBody {event} />
{:else if event.kind === 1063}
	<FileEventBody {event} />
{:else if [31922, 31923, 31924, 31925].includes(event.kind)}
	<CalendarEventBody {event} />
{:else if [9734, 9735].includes(event.kind)}
	<ZapEventBody {event} />
{:else if [13, 14, 15, 1059].includes(event.kind)}
	<EncryptedEventBody {event} />
{:else if [5, 43, 44, 1984].includes(event.kind)}
	<ModerationEventBody {event} />
{:else}
	<OtherEventBody {event} />
{/if}
