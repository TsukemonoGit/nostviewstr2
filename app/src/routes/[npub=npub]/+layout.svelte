<!-- app/src/routes/[npub=npub]/+layout.svelte -->
<script lang="ts">
	import { search10002Relays } from '#lib/nostr/relays.ts';
	import { watchRelayList } from '#lib/nostr/rx-nostr.ts';
	import { testRelays } from '#lib/vitest-examples/constants.ts';
		import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	$effect(() => watchRelayList(data.pubkey, testRelays));
</script>

{@render children()}