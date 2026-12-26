<!-- src/lib/components/list/UserListsPanel.svelte -->
<script lang="ts">
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	let {
		pubkey,
		returnTo = null,
		onclose
	}: { pubkey: string; returnTo?: HTMLElement | null; onclose: () => void } = $props();
</script>

<SidePanel label="この人のリスト" {returnTo} {onclose}>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">この人のリスト</h2>
		<button
			type="button"
			class="rounded border border-outline-variant px-2 py-1 text-xs"
			onclick={onclose}
		>
			閉じる
		</button>
	</div>
	<p class="mt-3 text-xs break-all text-on-surface-variant">{pubkey}</p>
	<p class="mt-3 text-sm text-on-surface-variant">（未実装）</p>
</SidePanel>
