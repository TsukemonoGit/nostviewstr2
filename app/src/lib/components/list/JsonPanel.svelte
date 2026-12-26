<!-- src/lib/components/list/JsonPanel.svelte -->
<script lang="ts">
	import type { Event as NostrEvent } from 'nostr-tools';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	let {
		event,
		returnTo = null,
		onclose
	}: { event: NostrEvent; returnTo?: HTMLElement | null; onclose: () => void } = $props();
</script>

<SidePanel label="生JSON" {returnTo} {onclose}>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">生JSON</h2>
		<button
			type="button"
			class="rounded border border-outline-variant px-2 py-1 text-xs"
			onclick={onclose}
		>
			閉じる
		</button>
	</div>
	<pre class="mt-3 text-xs break-all whitespace-pre-wrap">{JSON.stringify(event, null, 2)}</pre>
</SidePanel>
