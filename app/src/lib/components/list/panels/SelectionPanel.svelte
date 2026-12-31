<!-- src/lib/components/list/panels/SelectionPanel.svelte -->
<!-- 選択中タグの一覧＋実行（移動・削除）。選択の調整（すべて選択・個別解除・ジャンプ）もここに集約 -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import { ArrowRight } from '@lucide/svelte';
	import type { DraftTag } from '#lib/list/draft.svelte.ts';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';
	import PanelFooter from '#lib/components/ui/PanelFooter.svelte';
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
	<ul class="mt-2 space-y-3">
		{#each entries as entry (entry.uid)}
			<li class="flex items-start gap-2">
				<input
					type="checkbox"
					class="mt-3.5 h-4 w-4 shrink-0 accent-primary"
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
					class="icon-button"
					aria-label={$t('selectionPanel.jump')}
					title={$t('selectionPanel.jump')}
					onclick={() => onjump(entry.uid)}
				>
					<ArrowRight size={15} aria-hidden="true" />
				</button>
			</li>
		{/each}
	</ul>

	<PanelFooter label={$t('selectionPanel.actions')}>
		<!-- 下モーダルで横幅いっぱいに伸びないよう、自動幅のボタンを右寄せで並べる -->
		<div class="mt-2 flex flex-wrap justify-end gap-2">
			<button type="button" class="btn-primary" onclick={onmove}>
				{$t('selection.move')}
			</button>
			<button type="button" class="btn-danger" onclick={ondelete}>
				{$t('selection.delete')}
			</button>
		</div>
	</PanelFooter>
</SidePanel>
