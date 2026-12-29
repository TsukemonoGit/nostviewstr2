<!-- src/lib/components/list/dock/UnsavedBar.svelte -->
<!-- 未保存の変更があるときだけ下ドックに出すバー。レイアウト調整はここ -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';

	let {
		ondiscard,
		onpublish,
		publishing = false,
		progress = null,
		error = null,
		blockedReason = null
	}: {
		ondiscard: () => void;
		onpublish: () => void;
		publishing?: boolean;
		// 応答済みリレー数 / 対象リレー数
		progress?: { done: number; total: number } | null;
		error?: string | null;
		// 書き込めない理由。null なら書き込み可能
		blockedReason?: 'notLoggedIn' | 'notOwner' | null;
	} = $props();

	const canPublish = $derived(blockedReason === null);
	const publishLabel = $derived(
		publishing
			? progress && progress.total > 0
				? $t('unsaved.writingProgress', { done: progress.done, total: progress.total })
				: $t('unsaved.writing')
			: $t('unsaved.write')
	);
</script>

<div
	class="flex flex-wrap items-center gap-2 border-t border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface"
>
	<span class="flex-1">{$t('unsaved.message')}</span>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container disabled:opacity-50"
		disabled={publishing || !canPublish}
		onclick={onpublish}
	>
		{publishLabel}
	</button>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container disabled:opacity-50"
		disabled={publishing}
		onclick={ondiscard}
	>
		{$t('unsaved.discard')}
	</button>
	{#if blockedReason === 'notLoggedIn'}
		<p class="w-full text-xs text-on-surface-variant">{$t('unsaved.loginRequired')}</p>
	{:else if blockedReason === 'notOwner'}
		<p class="w-full text-xs text-on-surface-variant">{$t('unsaved.notOwner')}</p>
	{/if}
	{#if error}
		<div class="w-full space-y-1" role="alert">
			<p class="text-xs text-error">{$t('unsaved.writeFailed')}</p>
			<p class="text-xs text-on-surface-variant">{error}</p>
		</div>
	{/if}
</div>
