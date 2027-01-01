<!-- src/routes/[npub=npub]/[kind=kind]/+page.svelte -->
<!-- kindページはその場でリストを切り替えて表示する。
     identifierページは共有用URLで、ここからの移動先ではない（旧版と同じ） -->
<script lang="ts">
	import { PanelLeft } from '@lucide/svelte';
	import { getReplaceableIdentifier } from 'applesauce-core/helpers';
	import ListDetail from '#lib/components/list/ListDetail.svelte';
	import ListNav from '#lib/components/list/ListNav.svelte';
	import SideDrawer from '#lib/components/ui/SideDrawer.svelte';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import { subscribeForward } from '#lib/nostr/rx-nostr.ts';
	import { t } from '@konemono/svelte5-i18n';
	import type { PageProps } from './$types';
	import { MediaQuery, SvelteMap } from 'svelte/reactivity';
	import CreateListDialog from '#lib/components/list/CreateListDialog.svelte';
	import { toast } from '#lib/components/ui/toast.svelte.ts';
	import { auth } from '#lib/nostr/auth.svelte.ts';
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

	let createOpen = $state(false);

	function openCreate() {
		if (auth.pubkey !== data.pubkey) {
			toast.error($t(auth.pubkey ? 'editBlocked.notOwner' : 'editBlocked.notLoggedIn'), {
				id: 'list-edit-blocked',
				position: 'bottom-center'
			});
			return;
		}
		sheetOpen = false;
		createOpen = true;
	}

	function handleDirtyChange(value: boolean) {
		dirty = value;
		// 編集中に新しいリストが届いても、表示中のリストが入れ替わらないように固定する
		if (value) selected = selectedEntry?.identifier;
	}
</script>

{#snippet listNav()}
	<ListNav
		{lists}
		selectedId={selectedList?.id}
		showCreate={(data.kind >= 30000 && data.kind < 40000) || lists.length === 0}
		onselect={selectList}
		oncreate={openCreate}
	/>
{/snippet}

<div class="mx-auto max-w-[82rem] px-4 py-4">
	<p>pubkey: {data.pubkey}</p>
	<p>relays: {data.relays.join(', ')}</p>
	<p>kind: {data.kind}</p>

	{#if $lists$ === undefined}
		<p>読み込み中…</p>
	{:else}
		<div class="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-4">
			<nav
				class="hidden lg:sticky lg:top-4 lg:block lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto"
				aria-label="リスト一覧"
			>
				{@render listNav()}
			</nav>

			<div class="min-w-0">
				<button
					type="button"
					class="sticky top-2 z-10 mb-2 rounded border border-outline-variant bg-surface p-2 lg:hidden"
					aria-label="リスト一覧を開く"
					aria-haspopup="dialog"
					aria-expanded={sheetOpen}
					onclick={() => (sheetOpen = true)}
				>
					<PanelLeft size={20} />
				</button>

				{#if lists.length === 0}
					<p>まだ何も届いてない</p>
				{/if}
				{#if selectedList}
					<!-- リストごとに作り直す。未保存の下書きが前のリストに残らないように -->
					{#key selectedList.pubkey + selectedList.kind + (getReplaceableIdentifier(selectedList) ?? '')}
						<ListDetail list={selectedList} ondirtychange={handleDirtyChange} />
					{/key}
				{/if}
			</div>
		</div>

		{#if !desktop.current}
			<SideDrawer bind:open={sheetOpen} label="リスト一覧">
				{@render listNav()}
			</SideDrawer>
		{/if}
		<CreateListDialog
			bind:open={createOpen}
			kind={data.kind}
			pubkey={data.pubkey}
			existing={lists.map((entry) => entry.identifier)}
			oncreated={selectList}
		/>
	{/if}
</div>
