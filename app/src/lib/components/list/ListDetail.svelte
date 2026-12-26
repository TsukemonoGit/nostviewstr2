<!-- src/lib/components/list/ListDetail.svelte -->
<!-- 状態と部品の組み立てだけを持つ。見た目は各部品ファイル側 -->
<script lang="ts">
	import type { Event as NostrEvent } from 'nostr-tools';
	import TagCard from '#lib/components/tags/TagCard.svelte';
	import InsertionLine from '#lib/components/list/InsertionLine.svelte';
	import ListHeader from '#lib/components/list/ListHeader.svelte';
	import PublicPrivateTabs from '#lib/components/list/PublicPrivateTabs.svelte';
	import SelectionBar from '#lib/components/list/SelectionBar.svelte';
	import TagRow from '#lib/components/list/TagRow.svelte';
	import TagEditPanel from '#lib/components/list/TagEditPanel.svelte';
	import MovePanel from '#lib/components/list/MovePanel.svelte';
	import UnsavedBar from '#lib/components/list/UnsavedBar.svelte';
	import { ListDraft } from '#lib/list/draft.svelte.ts';
	import { t } from '@konemono/svelte5-i18n';

	let { list }: { list: NostrEvent } = $props();

	// 下書き。未保存の変更がある間は、元イベントが更新されても作り直さない
	let draft = $state<ListDraft>();
	$effect(() => {
		if (!draft || (draft.sourceId !== list.id && !draft.dirty)) {
			draft = new ListDraft(list);
		}
	});

	let tab = $state<'public' | 'private'>('public');
	let movingUid = $state<number | null>(null);
	let editingUid = $state<number | null>(null);
	let movePanelUid = $state<number | null>(null);
	let moveReturnTo = $state<HTMLElement | null>(null);

	const tags = $derived(tab === 'public' ? (draft?.publicTags ?? []) : (draft?.privateTags ?? []));
	// 移動対象が現在のタブに存在するときだけ挿入ラインを有効にする
	const editing = $derived(tags.find((entry) => entry.uid === editingUid));
	const moveTarget = $derived(tags.find((entry) => entry.uid === movePanelUid));
	const moving = $derived(
		movingUid !== null && tags.some((entry) => entry.uid === movingUid) ? movingUid : null
	);

	function insertAt(index: number) {
		if (moving === null) return;
		draft?.moveTag(moving, tab, index);
		movingUid = null;
	}
</script>

{#if draft}
	<section>
		<ListHeader {draft} />

		<PublicPrivateTabs
			{tab}
			onchange={(next: 'public' | 'private') => {
				tab = next;
				movingUid = null;
			}}
		/>

		{#if tab === 'private' && draft.privateTags === null}
			<p class="mt-4 text-sm text-on-surface-variant">
				プライベートタグがあります。表示するには復号が必要です（未実装）。
			</p>
		{:else}
			{#if moving !== null}
				<div
					class="mt-2 flex items-center gap-2 rounded border border-primary bg-surface p-2 text-sm"
				>
					<span>{$t('move.moving')}</span>
					<button
						type="button"
						class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
						onclick={() => (movingUid = null)}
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
					<li>
						<TagRow
							selected={draft.selected.has(entry.uid)}
							tag={entry.tag}
							moving={movingUid === entry.uid}
							onselect={() => draft?.toggleSelect(entry.uid)}
							onmove={(returnTo: HTMLElement) => {
								editingUid = null;
								moveReturnTo = returnTo;
								movePanelUid = entry.uid;
							}}
							onedit={() => {
								movePanelUid = null;
								editingUid = entry.uid;
							}}
							ondelete={() => {
								if (movingUid === entry.uid) movingUid = null;
								draft?.deleteTags([entry.uid]);
							}}
						>
							<TagCard tag={entry.tag} listKind={draft.kind} />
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

		{#if editing}
			<TagEditPanel
				entry={editing}
				onclose={() => (editingUid = null)}
				onsave={(tag: string[]) => {
					draft?.updateTag(editing.uid, tag);
					editingUid = null;
				}}
			/>
		{/if}

		{#if moveTarget}
			<MovePanel
				side={tab}
				canMoveToSide={draft.privateTags !== null}
				returnTo={moveReturnTo}
				onclose={() => (movePanelUid = null)}
				onreorder={() => {
					movingUid = moveTarget.uid;
					movePanelUid = null;
				}}
				onmovetoside={() => {
					draft?.moveToSide(moveTarget.uid, tab === 'public' ? 'private' : 'public');
					movePanelUid = null;
				}}
			/>
		{/if}

		{#if draft.selected.size > 0}
			<SelectionBar
				count={draft.selected.size}
				ondelete={() => {
					if (movingUid !== null && draft?.selected.has(movingUid)) movingUid = null;
					draft?.deleteTags(draft?.selected ?? []);
				}}
				onclear={() => draft?.clearSelection()}
			/>
		{/if}

		{#if draft.dirty}
			<UnsavedBar
				ondiscard={() => {
					movingUid = null;
					draft = new ListDraft(list);
				}}
			/>
		{/if}
	</section>
{/if}
