<!-- src/lib/components/list/PublicPrivateTabs.svelte -->
<script lang="ts">
	let {
		tab,
		onchange
	}: { tab: 'public' | 'private'; onchange: (tab: 'public' | 'private') => void } = $props();
</script>

<div class="mt-4 flex gap-1" role="tablist">
	<button
		type="button"
		role="tab"
		aria-selected={tab === 'public'}
		class="rounded-t border px-3 py-1 {tab === 'public'
			? 'bg-neutral-100 font-bold dark:bg-neutral-800'
			: ''}"
		onclick={() => onchange('public')}
	>
		パブリック
	</button>
	<button
		type="button"
		role="tab"
		aria-selected={tab === 'private'}
		class="rounded-t border px-3 py-1 {tab === 'private'
			? 'bg-neutral-100 font-bold dark:bg-neutral-800'
			: ''}"
		onclick={() => onchange('private')}
	>
		🔒 プライベート
	</button>
</div>
