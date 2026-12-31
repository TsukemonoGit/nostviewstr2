<!-- src/lib/components/ui/PanelHeader.svelte -->
<!-- サイドパネル共通の見出し＋閉じるボタン。各パネルの最上部に置く -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { X } from '@lucide/svelte';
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
	<h2 class="min-w-0 text-base font-bold tracking-tight">
		{title}{@render children?.()}
	</h2>
	<button
		type="button"
		class="btn-compact px-2 py-1"
		aria-label={$t('common.close')}
		onclick={onclose}
	>
		<X size={14} aria-hidden="true" />
		<span class="hidden sm:inline">{$t('common.close')}</span>
	</button>
</div>
