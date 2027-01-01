<!-- src/lib/components/list/ListTagList.svelte -->
<!-- 一覧本体。公開/プライベートのタブ切り替えで中身が変わる -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import { tick, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { createWindowVirtualizer } from '@tanstack/svelte-virtual';
	import LazyTagCard from '#lib/components/tags/LazyTagCard.svelte';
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
	let listElement = $state<HTMLUListElement>();
	let scrollMargin = $state(0);
	const cardHeights = new SvelteMap<number, number>();

	const virtualizer = createWindowVirtualizer<HTMLLIElement, number>({
		count: 0,
		estimateSize: () => 96,
		overscan: 5,
		gap: 8,
		useAnimationFrameWithResizeObserver: true
	});
	const visibleRows = $derived(
		$virtualizer.getVirtualItems().flatMap((item) => {
			const entry = tags[item.index];
			return entry?.uid === item.key ? [{ item, entry }] : [];
		})
	);

	$effect(() => {
		const draft = editor.draft;
		const uids = new Set(
			[...draft.publicTags, ...(draft.privateTags ?? [])].map((entry) => entry.uid)
		);
		untrack(() => {
			for (const uid of cardHeights.keys()) {
				if (!uids.has(uid)) cardHeights.delete(uid);
			}
		});
	});

	$effect(() => {
		const uids = tags.map((entry) => entry.uid);
		const margin = scrollMargin;
		untrack(() =>
			$virtualizer.setOptions({
				count: uids.length,
				scrollMargin: margin,
				getItemKey: (index) => uids[index]
			})
		);
	});

	$effect(() => {
		const node = listElement;
		if (!node) return;
		const update = () => {
			scrollMargin = node.getBoundingClientRect().top + window.scrollY;
		};
		let frame = 0;
		const scheduleUpdate = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(update);
		};
		update();
		const observer = new ResizeObserver(scheduleUpdate);
		observer.observe(document.body);
		if (node.parentElement) observer.observe(node.parentElement);
		window.addEventListener('resize', scheduleUpdate);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', scheduleUpdate);
		};
	});

	function measureRow(node: HTMLLIElement) {
		const instance = untrack(() => $virtualizer);
		instance.measureElement(node);
		return () => instance.measureElement(null);
	}

	export async function scrollToUid(uid: number): Promise<boolean> {
		const index = tags.findIndex((entry) => entry.uid === uid);
		if (index < 0) return false;
		const reached = await new Promise<boolean>((resolve) => {
			$virtualizer.scrollToIndex(index, { align: 'center', onSettled: resolve });
		});
		await tick();
		return reached;
	}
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
			<button type="button" class="btn-compact" onclick={() => void editor.decryptPrivate()}>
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
	<ul
		bind:this={listElement}
		class="relative mt-2"
		style:height={`${$virtualizer.getTotalSize()}px`}
	>
		{#each visibleRows as { item, entry } (item.key)}
			<li
				data-index={item.index}
				aria-posinset={item.index + 1}
				aria-setsize={tags.length}
				{@attach measureRow}
				{@attach rowAttachment(entry.uid)}
				tabindex="-1"
				class="absolute left-0 w-full rounded focus:outline-none {highlightUid === entry.uid
					? 'outline-2 outline-offset-2 outline-primary'
					: ''}"
				style:top={`${item.start - scrollMargin}px`}
			>
				<InsertionLine
					active={moving !== null}
					label={$t('move.insertHere')}
					oninsert={() => void editor.insertAt(item.index)}
				/>
				<TagRow
					tag={entry.tag}
					selected={editor.draft.selected.has(entry.uid)}
					moving={moving?.includes(entry.uid) ?? false}
					onselect={() => void editor.toggleSelect(entry.uid)}
					onmove={(returnTo: HTMLElement) => void editor.openMove([entry.uid], returnTo)}
					onedit={() => void editor.openEdit(entry.uid)}
					ondelete={() => void editor.deleteEntry(entry.uid)}
				>
					<LazyTagCard
						tag={entry.tag}
						placeholderHeight={cardHeights.get(entry.uid)}
						onheight={(height: number) => {
							if (cardHeights.get(entry.uid) !== height) cardHeights.set(entry.uid, height);
						}}
						onmenuaction={(action: TagMenuAction, returnTo: HTMLElement | null) => {
							editor.openAction(action, returnTo);
						}}
					/>
				</TagRow>
			</li>
		{/each}
	</ul>
	<InsertionLine
		active={moving !== null}
		label={$t('move.insertAtEnd')}
		oninsert={() => void editor.insertAt(tags.length)}
	/>
	{#if tags.length === 0}
		<p class="mt-4 text-sm text-on-surface-variant">{$t('list.empty')}</p>
	{/if}
{/if}
