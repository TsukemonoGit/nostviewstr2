<!-- src/routes/[npub=npub]/+page.svelte -->
<script lang="ts">
	import { nip19 } from 'nostr-tools';
	import { t } from '@konemono/svelte5-i18n';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const npub = $derived.by(() => {
		try {
			return nip19.npubEncode(data.pubkey);
		} catch {
			return data.pubkey;
		}
	});
</script>

<div class="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
	<div class="surface-card p-6">
		<h1 class="text-lg font-bold tracking-tight">{$t('profile.title')}</h1>
		<p class="mt-2 text-sm break-all text-on-surface-variant">{npub}</p>
		{#if data.relays.length > 0}
			<ul class="mt-4 flex flex-wrap gap-1.5">
				{#each data.relays as relay (relay)}
					<li
						class="rounded-full bg-surface-container px-2.5 py-0.5 text-xs break-all text-on-surface-variant"
					>
						{relay}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
