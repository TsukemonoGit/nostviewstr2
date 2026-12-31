<!-- src/routes/[npub=npub]/[kind=kind]/[identifier=identifier]/+page.svelte -->
<script lang="ts">
	import { FolderOpen, LoaderCircle } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import ListDetail from '#lib/components/list/ListDetail.svelte';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const filter = $derived({
		authors: [data.pubkey],
		kinds: [data.kind],
		'#d': [data.identifier]
	});

	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));
	// リストでかえってくるけどいっこしかないからあれをそうする処理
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
	{:else if list === undefined}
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
