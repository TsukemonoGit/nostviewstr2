<!-- src/lib/components/ui/ThemeToggle.svelte -->
<!-- ライト/ダーク手動切替ボタン。
     初期値はOS設定に従い、クリック後は保存した設定を優先する -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Moon, Sun } from '@lucide/svelte';
	import { currentTheme, initTheme, toggleTheme } from '#lib/theme.svelte.ts';

	onMount(initTheme);
</script>

<button
	type="button"
	class="fixed top-3 right-3 z-50 rounded-full border border-outline-variant bg-surface px-3 py-1 text-xs text-on-surface shadow-sm hover:bg-surface-container"
	aria-label={currentTheme() === 'dark' ? 'ライトテーマに切り替え' : 'ダークテーマに切り替え'}
	onclick={toggleTheme}
>
	{#if currentTheme() === 'dark'}<span class="inline-flex items-center gap-1">
			<Sun size={14} />ライト
		</span>{:else}<span class="inline-flex items-center gap-1"><Moon size={14} />ダーク</span>{/if}
</button>
