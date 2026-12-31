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
	class="border-t border-outline-variant/70 bg-surface/95 text-sm text-on-surface shadow-[0_-8px_24px_rgb(0_0_0/0.12)] backdrop-blur"
>
	<div class="mx-auto flex max-w-3xl flex-wrap items-center gap-1.5 px-4 py-2.5">
		<span class="mr-auto min-w-0 truncate px-0.5 font-semibold">
			{$t('selection.count', { count })}
		</span>
		<button type="button" class="btn-compact" onclick={onselectall}>
			{$t('selection.selectAll')}
		</button>
		<button type="button" class="btn-compact" onclick={onclearall}>
			{$t('selection.clearAll')}
		</button>
		<button type="button" class="btn-primary" onclick={(event) => onexecute(event.currentTarget)}>
			{$t('selection.execute')}
		</button>
	</div>
</div>
