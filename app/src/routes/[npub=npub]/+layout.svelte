<!-- app/src/routes/[npub=npub]/+layout.svelte -->
<script lang="ts">
	import { locale } from '@konemono/svelte5-i18n';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	//  import { search10002Relays } from '#lib/nostr/relays.ts';
	import { getRxNostr, watchRelayList } from '#lib/nostr/rx-nostr.ts';
	import { formatCreatedAt } from '#lib/nostr/time.ts';
	import { testRelays } from '#lib/vitest-examples/constants.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	$effect(() => watchRelayList(data.pubkey, testRelays));

	const relayList$ = $derived(
		eventStore.replaceable({ kind: 10002, pubkey: data.pubkey, relays: testRelays })
	);
</script>

<section style="border: 1px solid #999; padding: 0.5rem; margin: 0.5rem 0;">
	<h2>kind 10002購読状況（デバッグ）</h2>

	<p>pubkey: <code>{data.pubkey}</code></p>
	<p>hint relays: {testRelays.join(', ')}</p>
	<p>状態: {$relayList$ ? '取得済み' : '未取得'}</p>

	{#if $relayList$}
		<p>event id: <code>{$relayList$.id}</code></p>
		<p>
			created_at: {$relayList$.created_at}
			({formatCreatedAt($relayList$.created_at, $locale)})
		</p>

		<h3>rタグ</h3>
		<ul>
			{#each $relayList$.tags.filter((tag) => tag[0] === 'r') as tag (tag[1])}
				<li><code>{tag.join(' ')}</code></li>
			{/each}
		</ul>

		<h3>default relays</h3>
		<ul>
			{#each Object.values(getRxNostr().getDefaultRelays()) as relay (relay.url)}
				<li>
					<code>{relay.url}</code>
					read: {relay.read} / write: {relay.write}
				</li>
			{/each}
		</ul>
	{/if}
</section>

{@render children()}
