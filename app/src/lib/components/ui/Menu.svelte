<!-- src/lib/components/ui/Menu.svelte -->
<!-- 汎用⋯メニュー。項目は呼び出し側が渡す。
     キー操作（矢印・Escape・フォーカス）はここが持つ -->
<script lang="ts">
	export type MenuItem = {
		label: string;
		disabled?: boolean;
		onclick: (returnTo: HTMLElement) => void;
	};
	// セクションごとにグループ分けする。見出しは任意
	export type MenuSection = {
		heading?: string;
		items: MenuItem[];
	};

	let { label, sections }: { label: string; sections: MenuSection[] } = $props();

	let open = $state(false);
	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLDivElement>();

	function toggle() {
		open = !open;
		if (open) {
			requestAnimationFrame(() =>
				menu?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
			);
		}
	}

	function choose(item: MenuItem) {
		open = false;
		if (button) item.onclick(button);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			open = false;
			button?.focus();
			return;
		}
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		event.preventDefault();
		const elements = [
			...(menu?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
		];
		const index = elements.indexOf(document.activeElement as HTMLButtonElement);
		const next =
			event.key === 'ArrowDown'
				? elements[(index + 1) % elements.length]
				: elements[(index - 1 + elements.length) % elements.length];
		next?.focus();
	}
</script>

<div class="relative">
	<button
		bind:this={button}
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface hover:bg-surface-container"
		aria-label={label}
		aria-haspopup="menu"
		aria-expanded={open}
		onclick={toggle}
	>
		⋯
	</button>
	{#if open}
		<div
			bind:this={menu}
			class="absolute top-full right-0 z-10 mt-1 w-40 rounded border border-outline-variant bg-surface p-1 text-on-surface shadow-lg"
			role="menu"
			tabindex="-1"
			{onkeydown}
		>
			{#each sections as section, si (si)}
				{#if si > 0}
					<hr class="my-1 border-outline-variant" />
				{/if}
				{#if section.heading}
					<p class="px-2 pt-1 text-xs text-on-surface-variant">{section.heading}</p>
				{/if}
				{#each section.items as item (item.label)}
					<button
						type="button"
						class="block w-full rounded px-2 py-1 text-left text-sm hover:bg-surface-container disabled:opacity-40"
						role="menuitem"
						disabled={item.disabled}
						onclick={() => choose(item)}
					>
						{item.label}
					</button>
				{/each}
			{/each}
		</div>
	{/if}
</div>
