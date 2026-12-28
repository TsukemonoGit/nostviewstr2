<!-- src/lib/components/ui/RelayStatus.svelte -->
<!-- リレー接続状況ボタン＋パネル。閲覧用追加リレー（read専用）の追加・削除もここ -->
<script lang="ts">
	import { Circle, Plus, RadioTower, RefreshCcw, Trash2 } from '@lucide/svelte';
	import type { ConnectionState } from 'rx-nostr';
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

	const ERROR_STATES: ConnectionState[] = ['error', 'rejected', 'terminated'];

	let input = $state('');
	let invalid = $state(false);

	const baseUrls = $derived(baseRelayUrls.urls);
	// 今表示してるリレー（10002由来＋閲覧用）だけ数える。過去に接続した分は含めない
	const errorCount = $derived.by(() => {
		const urls = [...new Set([...baseUrls, ...viewerRelays.urls])];
		return urls.filter((u) => {
			const state = relayStateMap.get(u.replace(/\/$/, ''));
			return state && ERROR_STATES.includes(state);
		}).length;
	});
	// アイコン色はlumilumiと同じく、最も多い接続状態の色
	const iconColor = $derived.by(() => {
		const urls = [...new Set([...baseUrls, ...viewerRelays.urls])];
		const counts = new Map<string, number>();
		for (const u of urls) {
			const state = relayStateMap.get(u.replace(/\/$/, ''));
			if (state) counts.set(state, (counts.get(state) ?? 0) + 1);
		}
		let overall: string | undefined;
		let max = 0;
		for (const [state, count] of counts) {
			if (count > max) {
				max = count;
				overall = state;
			}
		}
		return stateTextColor(overall);
	});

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

	function stateColor(state: ConnectionState | undefined): string {
		switch (state) {
			case 'connecting':
				return 'bg-blue-500';
			case 'connected':
				return 'bg-green-500';
			case 'waiting-for-retrying':
			case 'retrying':
				return 'bg-yellow-500';
			case 'dormant':
				return 'bg-purple-500';
			case 'error':
			case 'rejected':
			case 'terminated':
				return 'bg-red-500';
			default:
				return 'bg-gray-500';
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

<div class="fixed top-3 right-28 z-50">
	<Popover
		label={$t('relayStatus.title')}
		triggerClass="flex items-end gap-0.5 rounded-full border border-outline-variant bg-surface px-3 py-1 text-xs text-on-surface shadow-sm hover:bg-surface-container"
	>
		{#snippet trigger()}
			<RadioTower size={16} class={iconColor} />
			{#if viewerRelays.urls.length > 0}<Plus size={12} />{/if}
			<div class="text-xs font-bold text-red-500">{errorCount !== 0 ? errorCount : ''}</div>
		{/snippet}
		<h2 class="font-bold">{$t('relayStatus.title')}</h2>

		<h3 class="mt-3 text-xs font-bold text-on-surface-variant">{$t('relayStatus.userRelays')}</h3>
		<ul class="mt-1 space-y-1">
			{#each baseUrls as url (url)}
				{let state = $derived(relayStateMap.get(url.replace(/\/$/, '')))}
				<li class="flex items-center gap-2 text-sm break-all">
					<Popover label="{url} status" contentClass="w-auto px-3 py-2">
						{#snippet trigger()}
							<Circle size={20} class="{stateTextColor(state)} min-w-[20px] fill-current" />
						{/snippet}
						{state}
					</Popover>
					<span class="min-w-0 flex-1">{url}</span>
					{#if state === 'error'}
						<button type="button" aria-label={$t('relayStatus.reconnect')} onclick={() => reconnectRelay(url)}>
							<RefreshCcw size={14} />
						</button>
					{/if}
				</li>
			{/each}
		</ul>

		<h3 class="mt-4 text-xs font-bold text-on-surface-variant">{$t('relayStatus.viewerRelays')}</h3>
		<ul class="mt-1 space-y-1">
			{#each viewerRelays.urls as url (url)}
				{let state = $derived(relayStateMap.get(url.replace(/\/$/, '')))}
				<li class="flex items-center gap-2 text-sm break-all">
					<Popover label="{url} status" contentClass="w-auto px-3 py-2">
						{#snippet trigger()}
							<Circle size={20} class="{stateTextColor(state)} min-w-[20px] fill-current" />
						{/snippet}
						{state}
					</Popover>
					<span class="min-w-0 flex-1">{url}</span>
					{#if state === 'error'}
						<button type="button" aria-label={$t('relayStatus.reconnect')} onclick={() => reconnectRelay(url)}>
							<RefreshCcw size={14} />
						</button>
					{/if}
					<button type="button" aria-label={$t('relayStatus.remove')} onclick={() => remove(url)}>
						<Trash2 size={14} />
					</button>
				</li>
			{/each}
		</ul>

		<div class="mt-3 flex gap-1">
			<input
				class="min-w-0 flex-1 rounded border border-outline-variant bg-surface px-2 py-1 text-sm text-on-surface"
				placeholder="wss://..."
				bind:value={input}
				onkeydown={(e) => e.key === 'Enter' && add()}
			/>
			<button
				type="button"
				class="rounded bg-primary px-3 py-1 text-sm text-on-primary"
				onclick={add}
			>
				{$t('relayStatus.add')}
			</button>
		</div>
		{#if invalid}
			<p class="mt-1 text-xs text-red-500">{$t('relayStatus.invalid')}</p>
		{/if}
	</Popover>
</div>
