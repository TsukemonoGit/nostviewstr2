<!-- src/lib/components/list/panels/UserListsPanel.svelte -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';

	let {
		pubkey,
		returnTo = null,
		onclose
	}: { pubkey: string; returnTo?: HTMLElement | null; onclose: () => void } = $props();
</script>

<SidePanel label={$t('userLists.title')} {returnTo} {onclose}>
	<PanelHeader title={$t('userLists.title')} {onclose} />
	<p class="mt-3 text-xs break-all text-on-surface-variant">{pubkey}</p>
	<p class="mt-3 text-sm text-on-surface-variant">{$t('userLists.notImplemented')}</p>
</SidePanel>
