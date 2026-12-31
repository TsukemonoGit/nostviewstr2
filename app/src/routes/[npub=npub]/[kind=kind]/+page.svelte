<!-- src/routes/[npub=npub]/[kind=kind]/+page.svelte -->
<!-- kindページはその場でリストを切り替えて表示する。
     identifierページは共有用URLで、ここからの移動先ではない（旧版と同じ） -->
<script lang="ts">
	import { ChevronDown, FolderOpen, LoaderCircle } from '@lucide/svelte';
	import { getReplaceableIdentifier } from 'applesauce-core/helpers';
	import ListDetail from '#lib/components/list/ListDetail.svelte';
	import ListSummaryCard from '#lib/components/list/ListSummaryCard.svelte';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
	import { t } from '@konemono/svelte5-i18n';
	import type { PageProps } from './$types';
	import { MediaQuery, SvelteMap } from 'svelte/reactivity';

	let { data }: PageProps = $props();

	const filter = $derived({ authors: [data.pubkey], kinds: [data.kind] });

	$effect(() => {
		const { sub } = subscribeForward([filter]);
		return () => sub.unsubscribe();
	});

	const lists$ = $derived(eventStore.timeline([filter]));

	// identifierごとに最新だけ残し、identifier順に並べる。
	// identifierが空のもの（10003などreplaceable）も1件として含む
	const lists = $derived.by(() => {
		const byIdentifier = new SvelteMap<string, NonNullable<typeof $lists$>[number]>();
		for (const list of $lists$ ?? []) {
			const identifier = getReplaceableIdentifier(list) ?? '';
			const current = byIdentifier.get(identifier);
			if (!current || list.created_at > current.created_at) byIdentifier.set(identifier, list);
		}
		return [...byIdentifier.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([identifier, list]) => ({ identifier, list }));
	});

	let selected = $state<string | undefined>(undefined);
	const selectedEntry = $derived(lists.find((entry) => entry.identifier === selected) ?? lists[0]);
	const selectedList = $derived(selectedEntry?.list);

	const desktop = new MediaQuery('(min-width: 1024px)');
	let sheetOpen = $state(false);
	// 表示には使わないので $state にしない
	let dirty = false;

	function selectList(identifier: string) {
		if (identifier !== selectedEntry?.identifier) {
			if (dirty && !window.confirm($t('list.switchDiscardConfirm'))) return;
			dirty = false;
			selected = identifier;
		}
		sheetOpen = false;
	}

	function handleDirtyChange(value: boolean) {
		dirty = value;
		// 編集中に新しいリストが届いても、表示中のリストが入れ替わらないように固定する
		if (value) selected = selectedEntry?.identifier;
	}
</script>

{#snippet listNav()}
	<div class="mb-3 flex items-center justify-between gap-2">
		<h2 class="text-sm font-semibold text-on-surface-variant">{$t('list.navTitle')}</h2>
		<span
			class="rounded-full bg-surface-container px-2 py-0.5 text-xs font-medium text-on-surface-variant"
		>
			{$t('list.listCount', { count: lists.length })}
		</span>
	</div>
	<ul class="space-y-2">
		{#each lists as { identifier, list } (identifier)}
			<li>
				<button
					type="button"
					class="w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
					aria-pressed={selectedList?.id === list.id}
					onclick={() => selectList(identifier)}
				>
					<ListSummaryCard {list} selected={selectedList?.id === list.id} />
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

<div class="mx-auto w-full max-w-[88rem] px-4 py-5 sm:px-6 sm:py-8">
	{#if $lists$ === undefined}
		<div
			class="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-on-surface-variant"
		>
			<LoaderCircle size={28} class="animate-spin text-primary" aria-hidden="true" />
			<p class="text-sm">{$t('list.loading')}</p>
		</div>
	{:else if lists.length === 0}
		<div
			class="mx-auto mt-8 max-w-md rounded-2xl border border-dashed border-outline-variant bg-surface/70 p-8 text-center"
		>
			<FolderOpen size={36} class="mx-auto text-on-surface-variant" aria-hidden="true" />
			<h2 class="mt-3 text-base font-bold">{$t('list.emptyTitle')}</h2>
			<p class="mt-1 text-sm text-on-surface-variant">{$t('list.emptyHint')}</p>
		</div>
	{:else}
		<div
			class="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-6 xl:grid-cols-[18rem_minmax(0,1fr)]"
		>
			<nav
				class="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:pr-1 lg:pb-4"
				aria-label={$t('list.navTitle')}
			>
				{@render listNav()}
			</nav>

			<div class="min-w-0">
				{#if lists.length > 1 && selectedList}
					<button
						type="button"
						class="mb-3 w-full rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:hidden"
						aria-haspopup="dialog"
						onclick={() => (sheetOpen = true)}
					>
						<span
							class="mb-1.5 inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant"
						>
							{$t('list.switchList')}<ChevronDown size={14} aria-hidden="true" />
						</span>
						<ListSummaryCard list={selectedList} />
					</button>
				{/if}

				{#if selectedList}
					<!-- リストごとに作り直す。未保存の下書きが前のリストに残らないように -->
					{#key selectedList.pubkey + selectedList.kind + (getReplaceableIdentifier(selectedList) ?? '')}
						<ListDetail list={selectedList} ondirtychange={handleDirtyChange} />
					{/key}
				{/if}
			</div>
		</div>

		{#if sheetOpen && !desktop.current}
			<SidePanel label={$t('list.navTitle')} onclose={() => (sheetOpen = false)}>
				{@render listNav()}
			</SidePanel>
		{/if}
	{/if}
</div>
