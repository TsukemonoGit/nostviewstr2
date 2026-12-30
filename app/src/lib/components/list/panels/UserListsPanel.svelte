<!-- src/lib/components/list/panels/UserListsPanel.svelte -->
<script lang="ts">
	import { getReplaceableIdentifier } from 'applesauce-core/helpers';
	import { resolve } from '$app/paths';
	import { nip19 } from 'nostr-tools';
	import type { Event as NostrEvent } from 'nostr-tools';
	import { t } from '@konemono/svelte5-i18n';
	import { SvelteMap } from 'svelte/reactivity';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';
	import ListSummaryCard from '#lib/components/list/ListSummaryCard.svelte';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
	import { search10002Relays } from '#lib/nostr/relays.ts';
	import { writeRelayUrlsFromRelayList } from '#lib/nostr/relayUrls.ts';

	let {
		pubkey,
		kind,
		returnTo = null,
		onclose
	}: {
		pubkey: string;
		// メニューを開いた側のリストと同じkindを表示する
		kind: number;
		returnTo?: HTMLElement | null;
		onclose: () => void;
	} = $props();

	const filter = $derived({ authors: [pubkey], kinds: [kind] });

	// 対象ユーザーのwriteリレーからリストを読む。取得できなければ既定リレーに任せる
	const relayList$ = $derived(
		eventStore.replaceable({ kind: 10002, pubkey, relays: search10002Relays })
	);
	const relays = $derived(writeRelayUrlsFromRelayList($relayList$));

	$effect(() => {
		const { sub } = subscribeForward([filter], relays.length > 0 ? relays : undefined);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));

	// identifierごとに最新だけ残し、identifier順に並べる
	const lists = $derived.by(() => {
		const byIdentifier = new SvelteMap<string, NostrEvent>();
		for (const list of $lists$ ?? []) {
			const identifier = getReplaceableIdentifier(list) ?? '';
			const current = byIdentifier.get(identifier);
			if (!current || list.created_at > current.created_at) byIdentifier.set(identifier, list);
		}
		return [...byIdentifier.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([identifier, list]) => ({ identifier, list }));
	});

	const npub = $derived.by(() => {
		try {
			return nip19.npubEncode(pubkey);
		} catch {
			return '';
		}
	});

	function hrefFor(list: NostrEvent): string | undefined {
		if (!npub) return undefined;
		const identifier = getReplaceableIdentifier(list);
		// identifierを持たないreplaceableリストはkindページへリンクする
		if (!identifier) {
			return resolve('/[npub=npub]/[kind=kind]', {
				npub,
				kind: String(list.kind)
			});
		}
		return resolve('/[npub=npub]/[kind=kind]/[identifier=identifier]', {
			npub,
			kind: String(list.kind),
			identifier
		});
	}
</script>

<SidePanel label={$t('userLists.title')} {returnTo} {onclose}>
	<PanelHeader title={$t('userLists.title')} {onclose} />
	<p class="mt-3 text-xs break-all text-on-surface-variant">{pubkey}</p>
	{#if $lists$ === undefined}
		<p class="mt-3 text-sm text-on-surface-variant">{$t('userLists.loading')}</p>
	{:else if lists.length === 0}
		<p class="mt-3 text-sm text-on-surface-variant">{$t('userLists.empty')}</p>
	{:else}
		<ul class="mt-3 space-y-2">
			{#each lists as { identifier, list } (identifier)}
				<li>
					<ListSummaryCard {list} href={hrefFor(list)} />
				</li>
			{/each}
		</ul>
	{/if}
</SidePanel>
