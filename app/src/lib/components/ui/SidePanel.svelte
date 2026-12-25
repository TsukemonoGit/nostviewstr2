<!-- src/lib/components/ui/SidePanel.svelte -->
<!-- 汎用パネル外側。PCでは右パネル、スマホでは下シート。
     フォーカス移動と戻しはここが持つ。中身は呼び出し側 -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { onDestroy, onMount } from 'svelte';

	let {
		label,
		returnTo = null,
		children
	}: {
		label: string;
		returnTo?: HTMLElement | null;
		children: Snippet;
	} = $props();

	let panel = $state<HTMLDivElement>();
	let previous: HTMLElement | null = null;
	onMount(() => {
		previous = returnTo ?? (document.activeElement as HTMLElement | null);
		// 入力欄を優先する。なければボタン
		(
			panel?.querySelector<HTMLElement>('input:not(:disabled)') ??
			panel?.querySelector<HTMLElement>('button:not(:disabled)')
		)?.focus();
	});
	onDestroy(() => previous?.focus());
</script>

<div
	bind:this={panel}
	class="fixed inset-x-0 bottom-0 z-10 max-h-[70vh] overflow-y-auto rounded-t-xl border bg-white p-4 shadow-lg md:inset-x-auto md:top-0 md:right-0 md:bottom-0 md:max-h-none md:w-80 md:rounded-none dark:border-neutral-700 dark:bg-neutral-900"
	role="dialog"
	aria-label={label}
>
	{@render children()}
</div>
