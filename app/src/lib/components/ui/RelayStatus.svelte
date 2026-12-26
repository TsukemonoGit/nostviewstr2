<!-- src/lib/components/ui/RelayStatus.svelte -->
<!-- リレー接続状況ボタン＋パネル。閲覧用追加リレー（read専用）の追加・削除もここ -->
<script lang="ts">
	import { Plus, RadioTower, RefreshCcw, Trash2 } from '@lucide/svelte';
	import type { ConnectionState } from 'rx-nostr';
	import {
		relayStateMap,
		viewerRelays,
		addViewerRelay,
		removeViewerRelay
	} from '#lib/nostr/relayStatus.svelte.ts';
	import { applyRelays, getBaseRelayUrls, reconnectRelay } from '#lib/nostr/rx-nostr.ts';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	const ERROR_STATES: ConnectionState[] = ['error', 'rejected', 'terminated'];

	let open = $state(false);
	let input = $state('');

	const baseUrls = $derived(open ? getBaseRelayUrls() : []);
	const errorCount = $derived(
		[...relayStateMap.values()].filter((s) => ERROR_STATES.includes(s)).length
	);

	function stateColor(state: ConnectionState | undefined): string {
		if (state === 'connected') return 'bg-green-500';
		if (state && ERROR_STATES.includes(state)) return 'bg-red-500';
		return 'bg-yellow-500';
	}

	function add() {
		if (addViewerRelay(input)) {
			input = '';
			applyRelays();
		}
	}

	function remove(url: string) {
		removeViewerRelay(url);
		applyRelays();
	}
</script>

<button
	type="button"
	class="fixed top-3 right-28 z-50 flex items-end gap-0.5 rounded-full border border-outline-variant bg-surface px-3 py-1 text-xs text-on-surface shadow-sm hover:bg-surface-container"
	aria-label="リレー接続状況"
	onclick={() => (open = true)}
>
	<RadioTower size={16} />
	{#if viewerRelays.urls.length > 0}<Plus size={12} />{/if}
	{#if errorCount > 0}<span class="font-bold text-red-500">{errorCount}</span>{/if}
</button>

{#if open}
	<SidePanel label="リレー接続状況" onclose={() => (open = false)}>
		<h2 class="font-bold">リレー接続状況</h2>

		<h3 class="mt-3 text-xs font-bold text-on-surface-variant">リストのユーザーのリレー</h3>
		<ul class="mt-1 space-y-1">
			{#each baseUrls as url (url)}
				{let state = $derived(relayStateMap.get(url))}
				<li class="flex items-center gap-2 text-sm break-all">
					<span class="h-2 w-2 shrink-0 rounded-full {stateColor(state)}" title={state}></span>
					<span class="min-w-0 flex-1">{url}</span>
					{#if state === 'error'}
						<button type="button" aria-label="再接続" onclick={() => reconnectRelay(url)}>
							<RefreshCcw size={14} />
						</button>
					{/if}
				</li>
			{/each}
		</ul>

		<h3 class="mt-4 text-xs font-bold text-on-surface-variant">閲覧用に追加したリレー</h3>
		<ul class="mt-1 space-y-1">
			{#each viewerRelays.urls as url (url)}
				{let state = $derived(relayStateMap.get(url))}
				<li class="flex items-center gap-2 text-sm break-all">
					<span class="h-2 w-2 shrink-0 rounded-full {stateColor(state)}" title={state}></span>
					<span class="min-w-0 flex-1">{url}</span>
					{#if state === 'error'}
						<button type="button" aria-label="再接続" onclick={() => reconnectRelay(url)}>
							<RefreshCcw size={14} />
						</button>
					{/if}
					<button type="button" aria-label="削除" onclick={() => remove(url)}>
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
				追加
			</button>
		</div>
	</SidePanel>
{/if}
