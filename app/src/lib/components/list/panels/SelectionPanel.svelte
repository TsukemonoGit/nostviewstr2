<!-- src/lib/components/list/panels/SelectionPanel.svelte -->
<!-- 選択中タグの一覧＋実行（移動・削除）。選択の調整（すべて選択・個別解除・ジャンプ）もここに集約 -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import type { DraftTag } from '#lib/list/draft.svelte.ts';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';
	import TagCard from '#lib/components/tags/TagCard.svelte';

	let {
		entries,
		returnTo = null,
		onclose,
		ondeselect,
		onjump,
		onmove,
		ondelete
	}: {
		entries: DraftTag[];
		returnTo?: HTMLElement | null;
		onclose: () => void;
		ondeselect: (uid: number) => void;
		onjump: (uid: number) => void;
		onmove: () => void;
		ondelete: () => void;
	} = $props();
</script>

<SidePanel label={$t('selectionPanel.title')} {returnTo} {onclose}>
	<div class="mb-2">
		<PanelHeader title={$t('selectionPanel.title')} {onclose}>
			<span class="ml-1 text-sm font-normal text-on-surface-variant">
				{$t('selection.count', { count: entries.length })}
			</span>
		</PanelHeader>
	</div>

	<!-- 個別解除はメインリストと同じチェックボックスで表す。✕ は削除と紛らわしいので使わない -->
	<ul class="mt-1 space-y-3">
		{#each entries as entry (entry.uid)}
			<li class="flex items-start gap-2">
				<input
					type="checkbox"
					class="mt-2 shrink-0"
					checked
					aria-label={$t('selectionPanel.remove')}
					onchange={(event) => {
						// 権限チェックで解除がブロックされた場合、ブラウザが外した見た目を戻す。
						// 許可された場合は選択解除で行ごと消える
						event.currentTarget.checked = true;
						ondeselect(entry.uid);
					}}
				/>
				<div class="min-w-0 flex-1">
					<TagCard tag={entry.tag} />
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

	<div class="mt-4 border-t border-outline-variant pt-3">
		<p class="text-sm text-on-surface-variant">{$t('selectionPanel.actions')}</p>
		<div class="mt-2 flex gap-2">
			<button
				type="button"
				class="flex-1 rounded bg-primary px-3 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover"
				onclick={onmove}
			>
				{$t('selection.move')}
			</button>
			<button
				type="button"
				class="flex-1 rounded border border-outline-variant px-3 py-2 text-sm text-error hover:bg-error-container hover:text-on-error-container"
				onclick={ondelete}
			>
				{$t('selection.delete')}
			</button>
		</div>
	</div>
</SidePanel>
