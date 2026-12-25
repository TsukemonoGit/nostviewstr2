<!-- src/lib/components/list/CardMenu.svelte -->
<!-- カードの⋯メニュー。中身の項目はここで増減する -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';

	let {
		onmove,
		ondelete
	}: {
		onmove: (returnTo: HTMLElement) => void;
		ondelete: () => void;
	} = $props();

	let open = $state(false);
	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLDivElement>();

	function toggle() {
		open = !open;
		if (open) {
			// 開いたら最初の項目へフォーカス
			requestAnimationFrame(() =>
				menu?.querySelector<HTMLButtonElement>('button')?.focus()
			);
		}
	}

	function choose(action: () => void) {
		open = false;
		action();
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			open = false;
			button?.focus();
			return;
		}
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		const items = [...(menu?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
		const index = items.indexOf(document.activeElement as HTMLButtonElement);
		const next =
			event.key === 'ArrowDown'
				? items[(index + 1) % items.length]
				: items[(index - 1 + items.length) % items.length];
		next?.focus();
	}
</script>

<div class="relative">
	<button
		bind:this={button}
		type="button"
		class="rounded border px-2 py-1 text-xs"
		aria-label={$t('cardMenu.title')}
		aria-haspopup="menu"
		aria-expanded={open}
		onclick={toggle}
	>
		⋯
	</button>
	{#if open}
		<div
			bind:this={menu}
			class="absolute top-full right-0 z-10 mt-1 w-40 rounded border bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
			role="menu"
			tabindex="-1"
			{onkeydown}
		>
			<button
				type="button"
				class="block w-full rounded px-2 py-1 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
				role="menuitem"
				onclick={() => button && choose(() => onmove(button!))}
			>
				{$t('cardMenu.move')}
			</button>
			<button
				type="button"
				class="block w-full rounded px-2 py-1 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
				role="menuitem"
				onclick={() => choose(ondelete)}
			>
				{$t('cardMenu.delete')}
			</button>
		</div>
	{/if}
</div>
