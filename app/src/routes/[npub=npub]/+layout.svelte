<!-- app/src/routes/[npub=npub]/+layout.svelte -->
<script lang="ts">
	import { watchRelayList } from '#lib/nostr/rx-nostr.ts';
	import { bootstrapRelays } from '#lib/nostr/relays.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// [npub]配下のどのページでも、そのユーザーのkind 10002を監視して既定リレーを更新する
	$effect(() => watchRelayList(data.pubkey, bootstrapRelays));
</script>

{@render children()}
