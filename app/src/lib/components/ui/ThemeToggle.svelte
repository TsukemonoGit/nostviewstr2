<!-- src/lib/components/ui/ThemeToggle.svelte -->
<!-- ライト/ダーク手動切替ボタン。
     初期値はOS設定に従い、クリック後は保存した設定を優先する -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Moon, Sun } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import { currentTheme, initTheme, toggleTheme } from '#lib/theme.svelte.ts';

	onMount(initTheme);
</script>

<button
	type="button"
	class="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-outline-variant/70 bg-surface px-3 text-xs font-medium text-on-surface shadow-xs transition hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
	aria-label={currentTheme() === 'dark' ? $t('theme.toLight') : $t('theme.toDark')}
	onclick={toggleTheme}
>
	{#if currentTheme() === 'dark'}
		<Sun size={15} aria-hidden="true" />
		<span class="hidden sm:inline">{$t('theme.light')}</span>
	{:else}
		<Moon size={15} aria-hidden="true" />
		<span class="hidden sm:inline">{$t('theme.dark')}</span>
	{/if}
</button>
