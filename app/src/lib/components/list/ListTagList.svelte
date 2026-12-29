<!-- src/lib/components/list/ListTagList.svelte -->
<!-- 一覧本体。公開/プライベートのタブ切り替えで中身が変わる -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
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
		<p class="mt-4 text-sm text-on-surface-variant">{$t('list.privateLoginRequired')}</p>
	{:else if editor.privateState === 'notOwner'}
		<p class="mt-4 text-sm text-on-surface-variant">{$t('list.privateNotOwner')}</p>
	{:else if editor.privateState === 'error'}
		<div class="mt-4 space-y-2">
			<p class="text-sm text-error">{$t('list.privateDecryptFailed')}</p>
			{#if editor.privateDecryptError}
				<p class="text-xs text-on-surface-variant">{editor.privateDecryptError}</p>
			{/if}
			<button
				type="button"
				class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
				onclick={() => void editor.decryptPrivate()}
			>
				{$t('list.privateRetry')}
			</button>
		</div>
	{:else}
		<p class="mt-4 text-sm text-on-surface-variant">{$t('list.privateDecrypting')}</p>
	{/if}
{:else}
	{#if moving}
		<div class="mt-2 flex items-center gap-2 rounded border border-primary bg-surface p-2 text-sm">
			<span>
				{moving.length > 1 ? $t('move.movingCount', { count: moving.length }) : $t('move.moving')}
			</span>
			<button
				type="button"
				class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
				onclick={() => editor.cancelMove()}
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
					label={$t('move.insertHere')}
					oninsert={() => void editor.insertAt(i)}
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
		<p class="mt-4 text-sm text-on-surface-variant">{$t('list.empty')}</p>
	{/if}
{/if}
