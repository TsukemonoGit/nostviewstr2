<script lang="ts">
	import './layout.css';
	import RelayStatus from '#lib/components/ui/RelayStatus.svelte';
	import SettingsMenu from '#lib/components/ui/SettingsMenu.svelte';
	import ThemeToggle from '#lib/components/ui/ThemeToggle.svelte';
	import Toast from '#lib/components/ui/Toast.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';
	import '#lib/i18n/index.ts';

	import { onMount } from 'svelte';
	import { initAuth } from '#lib/nostr/auth.svelte.ts';

	let { children }: LayoutProps = $props();

	onMount(async () => {
		await initAuth();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
<RelayStatus />
<SettingsMenu />
<ThemeToggle />
<Toast />
