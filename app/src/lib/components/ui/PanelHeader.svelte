<!-- src/lib/components/ui/PanelHeader.svelte -->
<!-- サイドパネル共通の見出し＋閉じるボタン。各パネルの最上部に置く -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '@konemono/svelte5-i18n';

	let {
		title,
		onclose,
		children
	}: {
		title: string;
		onclose: () => void;
		// 見出しの続きに件数などを見出し内へ出したいとき
		children?: Snippet;
	} = $props();
</script>

<div class="flex items-center justify-between gap-2">
	<h2 class="font-bold">{title}{@render children?.()}</h2>
	<button
		type="button"
		class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
		onclick={onclose}
	>
		{$t('common.close')}
	</button>
</div>
