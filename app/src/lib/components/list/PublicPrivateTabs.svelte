<!-- src/lib/components/list/PublicPrivateTabs.svelte -->
<!-- 公開／プライベートの切り替え。件数は補助表示で、タブ名はスクリーンリーダーでも変えない -->
<script lang="ts">
	import { Globe, Lock } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	let {
		tab,
		publicCount = null,
		privateCount = null,
		onchange
	}: {
		tab: 'public' | 'private';
		publicCount?: number | null;
		privateCount?: number | null;
		onchange: (tab: 'public' | 'private') => void;
	} = $props();
</script>

<div class="mt-4 flex w-fit max-w-full" role="tablist">
	<div
		class="inline-flex max-w-full rounded-full border border-outline-variant/70 bg-surface-container p-1"
	>
		<button
			type="button"
			role="tab"
			aria-selected={tab === 'public'}
			aria-label={$t('list.public')}
			class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition {tab ===
			'public'
				? 'bg-surface text-on-surface shadow-sm'
				: 'text-on-surface-variant hover:text-on-surface'}"
			onclick={() => onchange('public')}
		>
			<Globe size={14} aria-hidden="true" />
			{$t('list.public')}
			{#if publicCount !== null}
				<span
					class="rounded-full bg-surface-container px-1.5 text-xs text-on-surface-variant"
					aria-hidden="true"
				>
					{publicCount}
				</span>
			{/if}
		</button>
		<button
			type="button"
			role="tab"
			aria-selected={tab === 'private'}
			aria-label={$t('list.private')}
			class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition {tab ===
			'private'
				? 'bg-surface text-on-surface shadow-sm'
				: 'text-on-surface-variant hover:text-on-surface'}"
			onclick={() => onchange('private')}
		>
			<Lock size={14} aria-hidden="true" />
			{$t('list.private')}
			{#if privateCount !== null}
				<span
					class="rounded-full bg-surface-container px-1.5 text-xs text-on-surface-variant"
					aria-hidden="true"
				>
					{privateCount}
				</span>
			{/if}
		</button>
	</div>
</div>
