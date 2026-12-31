<!-- src/lib/components/ui/RelayStatus.svelte -->
<!-- リレー接続状況ボタン＋パネル。閲覧用追加リレー（read専用）の追加・削除もここ -->
<script lang="ts">
	import { Circle, Plus, RadioTower, RefreshCcw, Trash2 } from '@lucide/svelte';
	import {
		cleanRelayUrl,
		countErrorRelays,
		currentRelayUrls,
		overallRelayState
	} from '#lib/nostr/relayUrls.ts';
	import {
		baseRelayUrls,
		relayStateMap,
		viewerRelays,
		addViewerRelay,
		removeViewerRelay
	} from '#lib/nostr/relayStatus.svelte.ts';
	import { applyRelays, reconnectRelay } from '#lib/nostr/rx-nostr.ts';
	import { t } from '@konemono/svelte5-i18n';
	import Popover from '#lib/components/ui/Popover.svelte';

	let input = $state('');
	let invalid = $state(false);

	const baseUrls = $derived(baseRelayUrls.urls);
	const currentUrls = $derived(currentRelayUrls(baseUrls, viewerRelays.urls));
	const errorCount = $derived(countErrorRelays(currentUrls, relayStateMap));
	// アイコン色はlumilumiと同じく、最も多い接続状態の色
	const iconColor = $derived(stateTextColor(overallRelayState(currentUrls, relayStateMap)));

	// lumilumiのgetColorと同じ対応
	function stateTextColor(state: string | undefined): string {
		switch (state) {
			case 'connecting':
				return 'text-blue-500';
			case 'connected':
				return 'text-green-500';
			case 'waiting-for-retrying':
			case 'retrying':
				return 'text-yellow-500';
			case 'dormant':
				return 'text-purple-500';
			case 'error':
			case 'rejected':
			case 'terminated':
				return 'text-red-500';
			default:
				return 'text-gray-500';
		}
	}

	function add() {
		if (addViewerRelay(input)) {
			input = '';
			invalid = false;
			applyRelays();
		} else {
			invalid = true;
		}
	}

	function remove(url: string) {
		removeViewerRelay(url);
		applyRelays();
	}
</script>

{#snippet relayItem(url: string, removable: boolean)}
	{let state = $derived(relayStateMap.get(cleanRelayUrl(url)))}
	<li class="flex items-center gap-2 text-sm break-all">
		<Popover label="{url} status" contentClass="w-auto px-3 py-2">
			{#snippet trigger()}
				<Circle size={20} class="{stateTextColor(state)} min-w-[20px] fill-current" />
			{/snippet}
			{state}
		</Popover>
		<span class="min-w-0 flex-1">{url}</span>
		{#if state === 'error'}
			<button
				type="button"
				class="icon-button h-7 w-7"
				aria-label={$t('relayStatus.reconnect')}
				onclick={() => reconnectRelay(url)}
			>
				<RefreshCcw size={14} aria-hidden="true" />
			</button>
		{/if}
		{#if removable}
			<button
				type="button"
				class="icon-button h-7 w-7"
				aria-label={$t('relayStatus.remove')}
				onclick={() => remove(url)}
			>
				<Trash2 size={14} aria-hidden="true" />
			</button>
		{/if}
	</li>
{/snippet}

<Popover
	label={$t('relayStatus.title')}
	triggerClass="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-outline-variant/70 bg-surface px-2.5 text-on-surface shadow-xs transition hover:bg-surface-container"
>
	{#snippet trigger()}
		<RadioTower size={16} class={iconColor} aria-hidden="true" />
		{#if viewerRelays.urls.length > 0}<Plus size={12} aria-hidden="true" />{/if}
		<div class="text-xs font-bold text-error">{errorCount !== 0 ? errorCount : ''}</div>
	{/snippet}
	<h2 class="font-bold">{$t('relayStatus.title')}</h2>

	<h3 class="mt-3 text-xs font-semibold text-on-surface-variant">{$t('relayStatus.userRelays')}</h3>
	<ul class="mt-1 space-y-1">
		{#each baseUrls as url (url)}
			{@render relayItem(url, false)}
		{/each}
	</ul>

	<h3 class="mt-4 text-xs font-semibold text-on-surface-variant">
		{$t('relayStatus.viewerRelays')}
	</h3>
	<ul class="mt-1 space-y-1">
		{#each viewerRelays.urls as url (url)}
			{@render relayItem(url, true)}
		{/each}
	</ul>

	<div class="mt-3 flex gap-1.5">
		<input
			class="field-input min-w-0 flex-1"
			placeholder="wss://..."
			aria-label="relay URL"
			bind:value={input}
			onkeydown={(e) => e.key === 'Enter' && add()}
		/>
		<button type="button" class="btn-primary" onclick={add}>
			{$t('relayStatus.add')}
		</button>
	</div>
	{#if invalid}
		<p class="mt-1 text-xs text-error">{$t('relayStatus.invalid')}</p>
	{/if}
</Popover>
