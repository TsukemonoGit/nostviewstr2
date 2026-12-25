<!-- src/lib/components/list/CardMenu.svelte -->
<!-- カードの⋯メニュー。中身の項目はここで増減する -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';

	let {
		onmove,
		ondelete
	}: {
		onmove: () => void;
		ondelete: () => void;
	} = $props();

	let open = $state(false);

	function choose(action: () => void) {
		open = false;
		action();
	}
</script>

<div class="relative">
	<button
		type="button"
		class="rounded border px-2 py-1 text-xs"
		aria-label={$t('cardMenu.title')}
		aria-expanded={open}
		onclick={() => (open = !open)}
	>
		⋯
	</button>
	{#if open}
		<div
			class="absolute top-full right-0 z-10 mt-1 w-40 rounded border bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
			role="menu"
		>
			<button
				type="button"
				class="block w-full rounded px-2 py-1 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
				role="menuitem"
				onclick={() => choose(onmove)}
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
