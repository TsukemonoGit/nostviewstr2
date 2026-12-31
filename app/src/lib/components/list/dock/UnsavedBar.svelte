<!-- src/lib/components/list/dock/UnsavedBar.svelte -->
<!-- 未保存の変更があるときだけ下ドックに出すバー。レイアウト調整はここ -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';

	let {
		ondiscard,
		onpublish,
		publishing = false,
		progress = null,
		blockedReason = null,
		discardDisabled = false
	}: {
		ondiscard: () => void;
		onpublish: () => void;
		publishing?: boolean;
		// 応答済みリレー数 / 対象リレー数
		progress?: { done: number; total: number } | null;
		// 書き込めない理由。null なら書き込み可能。案内はトーストで別途通知する
		blockedReason?: 'notLoggedIn' | 'notOwner' | null;
		discardDisabled?: boolean;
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
	class="border-t border-outline-variant/70 bg-surface/95 text-sm text-on-surface shadow-[0_-8px_24px_rgb(0_0_0/0.12)] backdrop-blur"
>
	<div class="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-4 py-2.5">
		<span class="flex-1 font-medium">{$t('unsaved.message')}</span>
		<button
			type="button"
			class="btn-compact"
			disabled={publishing || !canPublish}
			onclick={onpublish}
		>
			{publishLabel}
		</button>
		<button
			type="button"
			class="btn-compact"
			disabled={publishing || discardDisabled}
			onclick={ondiscard}
		>
			{$t('unsaved.discard')}
		</button>
	</div>
</div>
