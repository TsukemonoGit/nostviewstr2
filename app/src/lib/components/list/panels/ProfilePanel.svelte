<!-- src/lib/components/list/panels/ProfilePanel.svelte -->
<script lang="ts">
	import type { ProfileContent } from 'applesauce-core/helpers';
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';

	let {
		profile,
		pubkey,
		returnTo = null,
		onclose
	}: {
		profile: ProfileContent;
		returnTo?: HTMLElement | null;
		onclose: () => void;
		pubkey: string;
	} = $props();

	const name = $derived(profile.display_name || profile.name || $t('profile.unknownName'));
</script>

<SidePanel label={$t('profile.title')} {returnTo} {onclose}>
	<PanelHeader title={$t('profile.title')} {onclose} />
	<div class="mt-3 flex items-center gap-3">
		{#if profile.picture}
			<img src={profile.picture} alt="" class="h-12 w-12 rounded-full object-cover" />
		{/if}
		<div class="min-w-0">
			<p class="font-bold wrap-break-word">{name}</p>
			{#if profile.nip05}
				<p class="text-xs break-all text-on-surface-variant">{profile.nip05}</p>
			{/if}
		</div>
	</div>
	{#if profile.about}
		<p class="mt-3 text-sm wrap-break-word whitespace-pre-wrap">{profile.about}</p>
	{/if}
	{#if profile.website}
		<p class="mt-3 text-xs break-all text-on-surface-variant">{profile.website}</p>
	{/if}
	<p class="text-sm wrap-break-word text-neutral-300">{pubkey}</p>
</SidePanel>
