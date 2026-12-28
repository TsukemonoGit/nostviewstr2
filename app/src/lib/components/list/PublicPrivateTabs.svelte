<!-- src/lib/components/list/PublicPrivateTabs.svelte -->
<script lang="ts">
	import { Lock } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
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
		class="rounded-t border border-outline-variant px-3 py-1 {tab === 'public'
			? 'bg-surface-container font-bold text-on-surface'
			: 'bg-surface text-on-surface-variant hover:bg-surface-container'}"
		onclick={() => onchange('public')}
	>
		{$t('list.public')}
	</button>
	<button
		type="button"
		role="tab"
		aria-selected={tab === 'private'}
		class="rounded-t border border-outline-variant px-3 py-1 {tab === 'private'
			? 'bg-surface-container font-bold text-on-surface'
			: 'bg-surface text-on-surface-variant hover:bg-surface-container'}"
		onclick={() => onchange('private')}
	>
		<span class="inline-flex items-center gap-1"><Lock size={14} />{$t('list.private')}</span>
	</button>
</div>
