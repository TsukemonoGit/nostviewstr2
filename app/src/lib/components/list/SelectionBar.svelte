<!-- src/lib/components/list/SelectionBar.svelte -->
<!-- 複数選択中だけ出る操作バー。選択集合に効く操作だけを持つ。
     一覧の確認・ジャンプは件数ボタンから開くパネルへ、実行系はここへ集約する -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import Menu, { type MenuSection } from '#lib/components/ui/Menu.svelte';

	let {
		count,
		onopen,
		onmove,
		ondelete,
		onselectall,
		onclearall
	}: {
		count: number;
		onopen: (returnTo: HTMLElement) => void;
		onmove: (returnTo: HTMLElement) => void;
		ondelete: () => void;
		onselectall: () => void;
		onclearall: () => void;
	} = $props();

	const menuSections = $derived<MenuSection[]>([
		{
			items: [
				{ label: $t('selection.selectAll'), onclick: () => onselectall() },
				{ label: $t('selection.clearAll'), onclick: () => onclearall() }
			]
		}
	]);
</script>

<div
	class="flex items-center gap-1.5 border-t border-outline-variant bg-surface px-2 py-2 text-sm text-on-surface shadow-[0_-2px_8px_rgb(0_0_0/0.12)]"
>
	<button
		type="button"
		class="shrink-0 rounded px-2 py-1.5 text-base leading-none text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
		aria-label={$t('selection.clearAll')}
		title={$t('selection.clearAll')}
		onclick={onclearall}
	>
		✕
	</button>
	<button
		type="button"
		class="flex min-w-0 items-center gap-1 rounded px-1.5 py-1.5 text-left font-medium hover:bg-surface-container"
		aria-haspopup="dialog"
		onclick={(event) => onopen(event.currentTarget)}
	>
		<span class="truncate">{$t('selection.count', { count })}</span>
		<span aria-hidden="true" class="text-xs text-on-surface-variant">▾</span>
	</button>

	<div class="ml-auto flex shrink-0 items-center gap-1">
		<button
			type="button"
			class="rounded bg-primary px-2.5 py-1.5 text-xs font-medium text-on-primary hover:bg-primary-hover"
			onclick={(event) => onmove(event.currentTarget)}
		>
			{$t('selection.move')}
		</button>
		<button
			type="button"
			class="rounded border border-outline-variant px-2.5 py-1.5 text-xs text-error hover:bg-error-container hover:text-on-error-container"
			onclick={ondelete}
		>
			{$t('selection.delete')}
		</button>
		<Menu label={$t('selection.more')} sections={menuSections} />
	</div>
</div>
