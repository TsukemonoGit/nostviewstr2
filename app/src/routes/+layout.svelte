<script lang="ts">
	import './layout.css';
	import { resolve } from '$app/paths';
	import { t } from '@konemono/svelte5-i18n';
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

<div class="flex min-h-dvh flex-col">
	<header
		class="sticky top-0 z-40 border-b border-outline-variant/60 bg-surface/85 backdrop-blur-md"
	>
		<div class="mx-auto flex h-14 w-full max-w-[88rem] items-center gap-3 px-4 sm:px-6">
			<a
				href={resolve('/')}
				class="flex min-w-0 items-center gap-2 rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
			>
				<img src={favicon} alt="" class="h-7 w-7 shrink-0" />
				<span class="truncate text-base font-bold tracking-tight">{$t('app.title')}</span>
				<span
					class="hidden shrink-0 rounded-full bg-primary-container px-2 py-0.5 text-[10px] font-semibold tracking-wide text-on-primary-container sm:inline"
				>
					{$t('app.nextGen')}
				</span>
			</a>
			<div class="ml-auto flex items-center gap-1.5">
				<RelayStatus />
				<SettingsMenu />
				<ThemeToggle />
			</div>
		</div>
	</header>
	<main class="flex-1">
		{@render children()}
	</main>
</div>
<Toast />
