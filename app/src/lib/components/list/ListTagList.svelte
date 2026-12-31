<!-- src/lib/components/list/ListTagList.svelte -->
<!-- 一覧本体。公開/プライベートのタブ切り替えで中身が変わる -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import { Inbox, Plus } from '@lucide/svelte';
	import TagCard from '#lib/components/tags/TagCard.svelte';
	import InsertionLine from '#lib/components/list/InsertionLine.svelte';
	import TagRow from '#lib/components/list/TagRow.svelte';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';
	import type { ListEditor } from '#lib/components/list/listEditor.svelte.ts';

	let {
		editor,
		highlightUid,
		rowAttachment
	}: {
		editor: ListEditor;
		// ジャンプ直後に強調する行の uid
		highlightUid: number | null;
		// 行の DOM 参照を ListDetail 側へ渡す（ジャンプ時のスクロール・フォーカス用）
		rowAttachment: (uid: number) => (node: HTMLElement) => () => void;
	} = $props();

	const tags = $derived(editor.tags);
	const moving = $derived(editor.moving);
</script>

{#if editor.tab === 'private' && editor.privateState !== 'ready'}
	{#if editor.privateState === 'notLoggedIn'}
		<div class="mt-3 surface-card p-5 text-sm text-on-surface-variant">
			{$t('list.privateLoginRequired')}
		</div>
	{:else if editor.privateState === 'notOwner'}
		<div class="mt-3 surface-card p-5 text-sm text-on-surface-variant">
			{$t('list.privateNotOwner')}
		</div>
	{:else if editor.privateState === 'error'}
		<div class="mt-3 space-y-2 surface-card p-5">
			<p class="text-sm text-error">{$t('list.privateDecryptFailed')}</p>
			{#if editor.privateDecryptError}
				<p class="text-xs text-on-surface-variant">{editor.privateDecryptError}</p>
			{/if}
			<button type="button" class="btn-compact" onclick={() => void editor.decryptPrivate()}>
				{$t('list.privateRetry')}
			</button>
		</div>
	{:else}
		<div class="mt-3 flex items-center gap-2 surface-card p-5 text-sm text-on-surface-variant">
			<span
				class="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-primary/30 border-t-primary"
				aria-hidden="true"
			></span>
			{$t('list.privateDecrypting')}
		</div>
	{/if}
{:else}
	<div class="mt-3 flex justify-end">
		<button
			type="button"
			class="btn-compact inline-flex items-center gap-1.5"
			onclick={() => void editor.openAdd()}
		>
			<Plus size={14} aria-hidden="true" />{$t('tagAdd.title')}
		</button>
	</div>
	{#if moving}
		<div
			class="mt-3 flex items-center gap-2 rounded-xl border border-primary/40 bg-primary-container/40 p-3 text-sm"
		>
			<span class="min-w-0 flex-1">
				{moving.length > 1 ? $t('move.movingCount', { count: moving.length }) : $t('move.moving')}
			</span>
			<button type="button" class="btn-compact" onclick={() => editor.cancelMove()}>
				{$t('move.cancel')}
			</button>
		</div>
	{/if}
	<ul class="mt-3 space-y-3">
		{#each tags as entry, i (entry.uid)}
			<li>
				<InsertionLine
					active={moving !== null}
					label={$t('move.insertHere')}
					oninsert={() => void editor.insertAt(i)}
				/>
			</li>
			<li
				{@attach rowAttachment(entry.uid)}
				tabindex="-1"
				class="rounded-2xl focus:outline-none {highlightUid === entry.uid
					? 'outline-2 outline-offset-2 outline-primary'
					: ''}"
			>
				<TagRow
					tag={entry.tag}
					selected={editor.draft.selected.has(entry.uid)}
					moving={moving?.includes(entry.uid) ?? false}
					onselect={() => void editor.toggleSelect(entry.uid)}
					onmove={(returnTo: HTMLElement) => void editor.openMove([entry.uid], returnTo)}
					onedit={() => void editor.openEdit(entry.uid)}
					ondelete={() => void editor.deleteEntry(entry.uid)}
				>
					<TagCard
						tag={entry.tag}
						onmenuaction={(action: TagMenuAction, returnTo: HTMLElement | null) => {
							editor.openAction(action, returnTo);
						}}
					/>
				</TagRow>
			</li>
		{/each}
		<li>
			<InsertionLine
				active={moving !== null}
				label={$t('move.insertAtEnd')}
				oninsert={() => void editor.insertAt(tags.length)}
			/>
		</li>
	</ul>
	{#if tags.length === 0}
		<div
			class="mt-3 flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface/60 px-4 py-10 text-center"
		>
			<Inbox size={28} class="text-on-surface-variant" aria-hidden="true" />
			<p class="text-sm text-on-surface-variant">{$t('list.empty')}</p>
		</div>
	{/if}
{/if}
