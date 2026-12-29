<!-- src/lib/components/list/dock/SelectionBar.svelte -->
<!-- 選択モードのドック: 件数（テキスト）／選択の調整（すべて選択・選択をすべて外す）／実行（一覧＋操作パネルを開く） -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';

	let {
		count,
		onselectall,
		onclearall,
		onexecute
	}: {
		count: number;
		onselectall: () => void;
		onclearall: () => void;
		onexecute: (returnTo: HTMLElement) => void;
	} = $props();
</script>

<div
	class="flex items-center gap-1.5 border-t border-outline-variant bg-surface px-2 py-2 text-sm text-on-surface shadow-[0_-2px_8px_rgb(0_0_0/0.12)]"
>
	<span class="min-w-0 flex-1 truncate px-1.5 font-medium">
		{$t('selection.count', { count })}
	</span>
	<button
		type="button"
		class="shrink-0 rounded border border-outline-variant px-2 py-1.5 text-xs hover:bg-surface-container"
		onclick={onselectall}
	>
		{$t('selection.selectAll')}
	</button>
	<button
		type="button"
		class="shrink-0 rounded border border-outline-variant px-2 py-1.5 text-xs hover:bg-surface-container"
		onclick={onclearall}
	>
		{$t('selection.clearAll')}
	</button>
	<button
		type="button"
		class="shrink-0 rounded bg-primary px-2.5 py-1.5 text-xs font-medium text-on-primary hover:bg-primary-hover"
		onclick={(event) => onexecute(event.currentTarget)}
	>
		{$t('selection.execute')}
	</button>
</div>
