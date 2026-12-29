<!-- src/lib/components/list/panels/JsonPanel.svelte -->
<script lang="ts">
	import type { Event as NostrEvent } from 'nostr-tools';
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';

	let {
		event,
		returnTo = null,
		onclose
	}: { event: NostrEvent; returnTo?: HTMLElement | null; onclose: () => void } = $props();
</script>

<SidePanel label={$t('json.title')} {returnTo} {onclose}>
	<PanelHeader title={$t('json.title')} {onclose} />
	<pre class="mt-3 text-xs break-all whitespace-pre-wrap">{JSON.stringify(event, null, 2)}</pre>
</SidePanel>
