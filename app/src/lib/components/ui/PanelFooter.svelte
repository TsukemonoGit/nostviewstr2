<!-- src/lib/components/ui/PanelFooter.svelte -->
<!-- パネル下部の操作エリア。区切り線と余白を各パネルでばらつかせないための共通枠 -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		label,
		children
	}: {
		label?: string;
		children: Snippet;
	} = $props();
</script>

<div class="mt-5 border-t border-outline-variant/70 pt-4">
	{#if label}
		<p class="text-xs font-medium text-on-surface-variant">{label}</p>
	{/if}
	{@render children()}
</div>
