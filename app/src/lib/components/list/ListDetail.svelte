<!-- src/lib/components/list/ListDetail.svelte -->
<!-- 状態と部品の組み立てだけを持つ。見た目は各部品ファイル側 -->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import type { Event as NostrEvent } from 'nostr-tools';
	import TagCard from '#lib/components/tags/TagCard.svelte';
	import InsertionLine from '#lib/components/list/InsertionLine.svelte';
	import ListHeader from '#lib/components/list/ListHeader.svelte';
	import PublicPrivateTabs from '#lib/components/list/PublicPrivateTabs.svelte';
	import SelectionBar from '#lib/components/list/SelectionBar.svelte';
	import SelectionPanel from '#lib/components/list/SelectionPanel.svelte';
	import TagRow from '#lib/components/list/TagRow.svelte';
	import TagEditPanel from '#lib/components/list/TagEditPanel.svelte';
	import ListHeaderEditPanel from '#lib/components/list/ListHeaderEditPanel.svelte';
	import MovePanel from '#lib/components/list/MovePanel.svelte';
	import ProfilePanel from '#lib/components/list/ProfilePanel.svelte';
	import UserListsPanel from '#lib/components/list/UserListsPanel.svelte';
	import JsonPanel from '#lib/components/list/JsonPanel.svelte';
	import UnsavedBar from '#lib/components/list/UnsavedBar.svelte';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';
	import { ListDraft } from '#lib/list/draft.svelte.ts';
	import { t } from '@konemono/svelte5-i18n';

	let { list, ondirtychange }: { list: NostrEvent; ondirtychange?: (dirty: boolean) => void } =
		$props();

	// 下書き。未保存の変更がある間は、元イベントが更新されても作り直さない
	let draft = $state<ListDraft>();
	$effect(() => {
		if (!draft || (draft.sourceId !== list.id && !draft.dirty)) {
			draft = new ListDraft(list);
			// 古い uid を参照する表示状態は下書きと一緒に無効になるのでリセットする
			movingUids = null;
			panel = null;
			highlightUid = null;
			clearHighlightTimer();
		}
	});

	$effect(() => {
		const dirty = draft?.dirty ?? false;
		untrack(() => ondirtychange?.(dirty));
	});

	// 同時に開くパネルは1枚だけにまとめる
	type Panel =
		| { kind: 'edit'; uid: number }
		| { kind: 'listEdit' }
		| { kind: 'move'; uids: number[]; returnTo: HTMLElement | null }
		| { kind: 'selection'; returnTo: HTMLElement | null }
		| (TagMenuAction & { returnTo: HTMLElement | null });

	let tab = $state<'public' | 'private'>('public');
	// 並べ替え（差し込み位置を選ぶモード）の対象。単体でも複数でも同じ配列で扱う
	let movingUids = $state<number[] | null>(null);
	let panel = $state<Panel | null>(null);

	// ジャンプ直後の一時ハイライト
	let highlightUid = $state<number | null>(null);
	let highlightTimer: ReturnType<typeof setTimeout> | undefined;
	// 画面下に固定した下ドックの実高さ。リスト末尾の余白確保に使う
	let dockHeight = $state(0);

	// 行のDOM参照。ジャンプ時のスクロール・フォーカスに使う
	const rowEls = new SvelteMap<number, HTMLElement>();

	const tags = $derived(tab === 'public' ? (draft?.publicTags ?? []) : (draft?.privateTags ?? []));
	const editingEntry = $derived.by(() => {
		const current = panel;
		return current?.kind === 'edit' ? tags.find((entry) => entry.uid === current.uid) : undefined;
	});
	const moveEntries = $derived.by(() => {
		const current = panel;
		return current?.kind === 'move' ? tags.filter((entry) => current.uids.includes(entry.uid)) : [];
	});
	const selectedEntries = $derived.by(() => {
		const current = draft;
		return current ? tags.filter((entry) => current.selected.has(entry.uid)) : [];
	});
	const selectedCount = $derived(draft?.selected.size ?? 0);
	const dockVisible = $derived((draft?.dirty ?? false) || selectedCount > 0);
	const moving = $derived(movingUids !== null && movingUids.length > 0 ? movingUids : null);
	const movePanel = $derived(
		panel !== null && panel.kind === 'move' && moveEntries.length > 0 ? panel : null
	);
	const selectionPanel = $derived(
		panel !== null && panel.kind === 'selection' && selectedEntries.length > 0 ? panel : null
	);
	const highlightedIndex = $derived(
		highlightUid === null ? -1 : tags.findIndex((entry) => entry.uid === highlightUid)
	);

	// 最後の1件を解除したら選択パネルも閉じる（選択0件では開いている意味がない）
	$effect(() => {
		if (panel?.kind === 'selection' && selectedCount === 0) {
			panel = null;
		}
	});

	$effect(() => {
		return () => clearTimeout(highlightTimer);
	});

	function rowAttachment(uid: number) {
		return (node: HTMLElement) => {
			rowEls.set(uid, node);
			return () => {
				if (rowEls.get(uid) === node) rowEls.delete(uid);
			};
		};
	}

	function clearHighlightTimer() {
		clearTimeout(highlightTimer);
		highlightTimer = undefined;
	}

	function changeTab(next: 'public' | 'private') {
		if (next === tab) return;
		tab = next;
		// 選択はタブをまたがない。移動モードやパネルもタブ切り替えで閉じる
		movingUids = null;
		panel = null;
		highlightUid = null;
		clearHighlightTimer();
		draft?.clearSelection();
	}

	function insertAt(index: number) {
		if (!moving) return;
		draft?.moveTags(moving, tab, index);
		movingUids = null;
	}

	// 選択パネルの行からリストの該当位置へ移動する。選択は維持する
	async function jumpTo(uid: number) {
		panel = null;
		// パネルを閉じる時のフォーカス復帰より後に、対象行へフォーカスを移す
		await tick();
		const el = rowEls.get(uid);
		if (!el) return;
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
		el.focus({ preventScroll: true });
		highlightUid = uid;
		clearHighlightTimer();
		highlightTimer = setTimeout(() => {
			highlightUid = null;
		}, 1600);
	}

	function selectAll() {
		if (!draft) return;
		draft.selectTags(tags.map((entry) => entry.uid));
	}

	function deleteEntry(uid: number) {
		if (movingUids?.includes(uid)) {
			const rest = movingUids.filter((target) => target !== uid);
			movingUids = rest.length > 0 ? rest : null;
		}
		draft?.deleteTags([uid]);
	}

	function deleteSelected() {
		if (!draft) return;
		if (movingUids) {
			const rest = movingUids.filter((uid) => !draft?.selected.has(uid));
			movingUids = rest.length > 0 ? rest : null;
		}
		draft.deleteTags([...draft.selected]);
	}

	function startReorder() {
		if (moveEntries.length === 0) return;
		movingUids = moveEntries.map((entry) => entry.uid);
		panel = null;
	}

	function moveToOtherSide() {
		if (!draft || moveEntries.length === 0) return;
		const toSide = tab === 'public' ? 'private' : 'public';
		const uids = moveEntries.map((entry) => entry.uid);
		for (const uid of uids) draft.moveToSide(uid, toSide);
		draft.deselectTags(uids);
		if (movingUids) {
			const moved = new Set(uids);
			const rest = movingUids.filter((uid) => !moved.has(uid));
			movingUids = rest.length > 0 ? rest : null;
		}
		panel = null;
	}

	function discard() {
		movingUids = null;
		panel = null;
		highlightUid = null;
		clearHighlightTimer();
		draft = new ListDraft(list);
	}
</script>

{#if draft}
	<section
		style:padding-bottom={dockVisible ? `${dockHeight + 24}px` : undefined}
		style:--dock-height={dockVisible ? `${dockHeight}px` : '0px'}
	>
		<div class="xl:grid xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start xl:gap-4">
			<div class="min-w-0">
				<ListHeader {draft} {tab} onedit={() => (panel = { kind: 'listEdit' })} />

				<PublicPrivateTabs {tab} onchange={changeTab} />

				{#if tab === 'private' && draft.privateTags === null}
					<p class="mt-4 text-sm text-on-surface-variant">
						プライベートタグがあります。表示するには復号が必要です（未実装）。
					</p>
				{:else}
					{#if moving}
						<div
							class="mt-2 flex items-center gap-2 rounded border border-primary bg-surface p-2 text-sm"
						>
							<span>
								{moving.length > 1
									? $t('move.movingCount', { count: moving.length })
									: $t('move.moving')}
							</span>
							<button
								type="button"
								class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
								onclick={() => (movingUids = null)}
							>
								{$t('move.cancel')}
							</button>
						</div>
					{/if}
					<ul class="mt-2 space-y-2">
						{#each tags as entry, i (entry.uid)}
							<li>
								<InsertionLine
									active={moving !== null}
									label="ここに差し込む"
									oninsert={() => insertAt(i)}
								/>
							</li>
							<li
								{@attach rowAttachment(entry.uid)}
								tabindex="-1"
								class="rounded focus:outline-none {highlightUid === entry.uid
									? 'outline-2 outline-offset-2 outline-primary'
									: ''}"
							>
								<TagRow
									selected={draft.selected.has(entry.uid)}
									tag={entry.tag}
									moving={moving?.includes(entry.uid) ?? false}
									onselect={() => draft?.toggleSelect(entry.uid)}
									onmove={(returnTo: HTMLElement) => {
										panel = { kind: 'move', uids: [entry.uid], returnTo };
									}}
									onedit={() => {
										panel = { kind: 'edit', uid: entry.uid };
									}}
									ondelete={() => deleteEntry(entry.uid)}
								>
									<TagCard
										tag={entry.tag}
										listKind={draft.kind}
										onmenuaction={(action: TagMenuAction, returnTo: HTMLElement | null) => {
											panel = { ...action, returnTo };
										}}
									/>
								</TagRow>
							</li>
						{/each}
						<li>
							<InsertionLine
								active={moving !== null}
								label="末尾に差し込む"
								oninsert={() => insertAt(tags.length)}
							/>
						</li>
					</ul>
					{#if tags.length === 0}
						<p class="mt-4 text-sm text-on-surface-variant">タグがありません。</p>
					{/if}
				{/if}
			</div>

			<!-- PCの右カラム。パネルが閉じていても幅を確保する -->
			<div class="xl:sticky xl:top-4">
				{#key panel}
					{#if panel?.kind === 'listEdit'}
						<ListHeaderEditPanel {draft} onclose={() => (panel = null)} />
					{/if}

					{#if editingEntry}
						<TagEditPanel
							entry={editingEntry}
							onclose={() => (panel = null)}
							onsave={(tag: string[]) => {
								draft?.updateTag(editingEntry.uid, tag);
								panel = null;
							}}
						/>
					{/if}

					{#if movePanel}
						<MovePanel
							side={tab}
							count={moveEntries.length}
							canMoveToSide={draft.privateTags !== null}
							returnTo={movePanel.returnTo}
							onclose={() => (panel = null)}
							onreorder={startReorder}
							onmovetoside={moveToOtherSide}
						/>
					{/if}

					{#if selectionPanel}
						<SelectionPanel
							entries={selectedEntries}
							listKind={draft.kind}
							returnTo={selectionPanel.returnTo}
							onclose={() => (panel = null)}
							ondeselect={(uid: number) => draft?.toggleSelect(uid)}
							onjump={(uid: number) => void jumpTo(uid)}
							onmove={() => {
								panel = {
									kind: 'move',
									uids: selectedEntries.map((entry) => entry.uid),
									returnTo: selectionPanel.returnTo
								};
							}}
							ondelete={() => {
								deleteSelected();
								panel = null;
							}}
						/>
					{/if}

					{#if panel?.kind === 'profile'}
						<ProfilePanel
							profile={panel.profile}
							returnTo={panel.returnTo}
							onclose={() => (panel = null)}
						/>
					{:else if panel?.kind === 'userLists'}
						<UserListsPanel
							pubkey={panel.pubkey}
							returnTo={panel.returnTo}
							onclose={() => (panel = null)}
						/>
					{:else if panel?.kind === 'json'}
						<JsonPanel
							event={panel.event}
							returnTo={panel.returnTo}
							onclose={() => (panel = null)}
						/>
					{/if}
				{/key}
			</div>
		</div>

		<p class="sr-only" aria-live="polite">
			{highlightedIndex >= 0 ? $t('selectionPanel.jumped', { index: highlightedIndex + 1 }) : ''}
		</p>

		{#if dockVisible}
			<!-- リストの長さに関係なく同じ位置に出るよう画面下に固定する。
			     最終行が隠れないよう、section 側にこのドックの高さ分の余白を確保する -->
			<div
				class="fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)]"
				bind:clientHeight={dockHeight}
			>
				{#if draft.dirty}
					<UnsavedBar ondiscard={discard} />
				{/if}
				{#if selectedCount > 0}
					<SelectionBar
						count={selectedCount}
						onselectall={selectAll}
						onclearall={() => draft?.clearSelection()}
						onexecute={(returnTo: HTMLElement) => (panel = { kind: 'selection', returnTo })}
					/>
				{/if}
			</div>
		{/if}
	</section>
{/if}
