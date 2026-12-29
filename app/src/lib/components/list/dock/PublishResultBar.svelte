<!-- src/lib/components/list/dock/PublishResultBar.svelte -->
<!-- 書き込み完了後のリレー別結果。成功・一部失敗・全滅のどれでも表示し、閉じるまで残す -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import type { RelayPublishResult, RelayPublishStatus } from '#lib/list/publish.ts';

	let {
		relays,
		onclose
	}: {
		relays: RelayPublishResult[];
		onclose: () => void;
	} = $props();

	const okCount = $derived(relays.filter((relay) => relay.status === 'ok').length);
	const total = $derived(relays.length);
	const summary = $derived(
		okCount === total
			? $t('publish.done')
			: okCount === 0
				? $t('publish.allFailed')
				: $t('publish.partial', { ok: okCount, total })
	);

	function statusLabel(status: RelayPublishStatus): string {
		switch (status) {
			case 'ok':
				return $t('publish.relayOk');
			case 'rejected':
				return $t('publish.relayRejected');
			case 'timeout':
				return $t('publish.relayTimeout');
			case 'pending':
				return $t('publish.relayPending');
		}
	}

	function mark(status: RelayPublishStatus): string {
		switch (status) {
			case 'ok':
				return '○';
			case 'rejected':
				return '×';
			case 'timeout':
				return '−';
			case 'pending':
				return '…';
		}
	}
</script>

<div
	class="flex flex-wrap items-start gap-2 border-t border-outline-variant bg-surface-container px-3 py-2 text-sm text-on-surface"
>
	<span class="flex-1 font-medium">{summary}</span>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container-high"
		onclick={onclose}
	>
		{$t('publish.close')}
	</button>
	<ul class="w-full space-y-1">
		{#each relays as relay (relay.url)}
			<li class="flex flex-wrap items-baseline gap-2 text-xs">
				<span aria-hidden="true">{mark(relay.status)}</span>
				<span class="font-mono break-all">{relay.url}</span>
				<span class="text-on-surface-variant">{statusLabel(relay.status)}</span>
				{#if relay.notice}
					<span class="break-words text-on-surface-variant">{relay.notice}</span>
				{/if}
			</li>
		{/each}
	</ul>
</div>
