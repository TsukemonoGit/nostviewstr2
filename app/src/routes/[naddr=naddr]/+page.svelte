<!-- src/routes/[naddr=naddr]/+page.svelte -->
<script lang="ts">
	import { FolderOpen, LoaderCircle } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { bootstrapRelays } from '#lib/nostr/relays.ts';
	import { subscribeForward, watchRelayList } from '#lib/nostr/rx-nostr.ts';
	import ListDetail from '#lib/components/list/ListDetail.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// [npub]配下ではないので、kind 10002の監視もここで始める。
	// naddrにリレーのヒントがあればそれを、なければ既定のリレーを使う
	$effect(() =>
		watchRelayList(
			data.address.pubkey,
			data.address.relays?.length ? data.address.relays : bootstrapRelays
		)
	);

	const filter = $derived({
		authors: [data.address.pubkey],
		kinds: [data.address.kind],
		// identifierが空（kind 10002など）なら#dを付けない
		...(data.address.identifier ? { '#d': [data.address.identifier] } : {})
	});

	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));
	// naddrが指すのは1件だけなので、identifierページと同じく先頭を取る
	const list = $derived($lists$?.[0]);
</script>

<div class="mx-auto w-full max-w-[88rem] px-4 py-5 sm:px-6 sm:py-8">
	{#if $lists$ === undefined}
		<div
			class="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-on-surface-variant"
		>
			<LoaderCircle size={28} class="animate-spin text-primary" aria-hidden="true" />
			<p class="text-sm">{$t('list.loading')}</p>
		</div>
	{:else if !list}
		<div
			class="mx-auto mt-8 max-w-md rounded-2xl border border-dashed border-outline-variant bg-surface/70 p-8 text-center"
		>
			<FolderOpen size={36} class="mx-auto text-on-surface-variant" aria-hidden="true" />
			<p class="mt-3 text-sm text-on-surface-variant">{$t('list.notFound')}</p>
		</div>
	{:else}
		<ListDetail {list} />
	{/if}
</div>
