<!-- src/lib/components/list/SelectionPanel.svelte -->
<!-- 選択中タグの一覧。閲覧・個別解除・リストへのジャンプだけを持つ。
     移動や削除の実行は下の選択バーに任せる -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import type { DraftTag } from '#lib/list/draft.svelte.ts';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import TagCard from '#lib/components/tags/TagCard.svelte';

	let {
		entries,
		listKind,
		returnTo = null,
		onclose,
		ondeselect,
		onjump
	}: {
		entries: DraftTag[];
		listKind: number;
		returnTo?: HTMLElement | null;
		onclose: () => void;
		ondeselect: (uid: number) => void;
		onjump: (uid: number) => void;
	} = $props();
</script>

<SidePanel label={$t('selectionPanel.title')} {returnTo} {onclose}>
	<div class="flex items-center justify-between gap-2">
		<h2 class="font-bold">
			{$t('selectionPanel.title')}
			<span class="ml-1 text-sm font-normal text-on-surface-variant">
				{$t('selection.count', { count: entries.length })}
			</span>
		</h2>
		<button
			type="button"
			class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
			onclick={onclose}
		>
			{$t('tagEdit.close')}
		</button>
	</div>

	<!-- 個別解除はメインリストと同じチェックボックスで表す。✕ は削除と紛らわしいので使わない -->
	<ul class="mt-3 space-y-3">
		{#each entries as entry (entry.uid)}
			<li class="flex items-start gap-2">
				<input
					type="checkbox"
					class="mt-2 shrink-0"
					checked
					aria-label={$t('selectionPanel.remove')}
					onchange={() => ondeselect(entry.uid)}
				/>
				<div class="min-w-0 flex-1">
					<TagCard tag={entry.tag} {listKind} />
				</div>
				<button
					type="button"
					class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
					aria-label={$t('selectionPanel.jump')}
					title={$t('selectionPanel.jump')}
					onclick={() => onjump(entry.uid)}
				>
					→
				</button>
			</li>
		{/each}
	</ul>
</SidePanel>
