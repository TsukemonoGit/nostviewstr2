<!-- src/lib/components/list/ProfilePanel.svelte -->
<script lang="ts">
	import type { ProfileContent } from 'applesauce-core/helpers';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	let {
		profile,
		returnTo = null,
		onclose
	}: { profile: ProfileContent; returnTo?: HTMLElement | null; onclose: () => void } = $props();

	const name = $derived(profile.display_name || profile.name || '（名前なし）');
</script>

<SidePanel label="プロフィール" {returnTo} {onclose}>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">プロフィール</h2>
		<button
			type="button"
			class="rounded border border-outline-variant px-2 py-1 text-xs"
			onclick={onclose}
		>
			閉じる
		</button>
	</div>
	<div class="mt-3 flex items-center gap-3">
		{#if profile.picture}
			<img src={profile.picture} alt="" class="h-12 w-12 rounded-full object-cover" />
		{/if}
		<div class="min-w-0">
			<p class="font-bold break-words">{name}</p>
			{#if profile.nip05}
				<p class="text-xs break-all text-on-surface-variant">{profile.nip05}</p>
			{/if}
		</div>
	</div>
	{#if profile.about}
		<p class="mt-3 text-sm break-words whitespace-pre-wrap">{profile.about}</p>
	{/if}
	{#if profile.website}
		<p class="mt-3 text-xs break-all text-on-surface-variant">{profile.website}</p>
	{/if}
</SidePanel>
