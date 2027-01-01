<!-- src/lib/components/ui/Menu.svelte -->
<!-- 汎用⋯メニュー。項目は呼び出し側が渡す。
     開閉・配置（下に入らなければ上へ反転）・キー操作・フォーカス管理は Bits UI の DropdownMenu に任せる -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Ellipsis } from '@lucide/svelte';
	import { DropdownMenu } from 'bits-ui';
	import { fade } from 'svelte/transition';

	import type { MenuItem, MenuSection } from '#lib/components/ui/menu.ts';

	let {
		label,
		sections,
		trigger
	}: {
		label: string;
		sections: MenuSection[];
		trigger?: Snippet;
	} = $props();

	let button = $state<HTMLButtonElement | null>(null);

	function choose(item: MenuItem) {
		if (button) item.onclick(button);
	}

	// 項目選択でサイドパネル等のダイアログへフォーカスが移った場合は、
	// 閉じたメニューがトリガーへフォーカスを戻して奪わないようにする
	function handleCloseAutoFocus(event: Event) {
		const active = document.activeElement;
		if (active instanceof HTMLElement && active.closest('[role="dialog"]')) {
			event.preventDefault();
		}
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		bind:ref={button}
		class={trigger
			? 'min-w-0 flex-1 text-left'
			: 'rounded border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface hover:bg-surface-container'}
		aria-label={label}
	>
		{#if trigger}{@render trigger()}{:else}<Ellipsis size={16} />{/if}
	</DropdownMenu.Trigger>
	<DropdownMenu.Portal>
		<DropdownMenu.Content
			forceMount
			side="bottom"
			align={trigger ? 'start' : 'end'}
			sideOffset={4}
			collisionPadding={8}
			onCloseAutoFocus={handleCloseAutoFocus}
		>
			{#snippet child({ wrapperProps, props, open })}
				{#if open}
					<div {...wrapperProps}>
						<div
							{...props}
							transition:fade={{ duration: 120 }}
							class="z-50 w-max max-w-[calc(100vw-1rem)] min-w-40 rounded border border-outline-variant bg-surface p-1 text-on-surface shadow-lg"
						>
							{#each sections as section, si (si)}
								{#if si > 0}
									<DropdownMenu.Separator class="my-1 border-t border-outline-variant" />
								{/if}
								<DropdownMenu.Group>
									{#if section.heading}
										<DropdownMenu.GroupHeading class="px-2 pt-1 text-xs text-on-surface-variant">
											{section.heading}
										</DropdownMenu.GroupHeading>
									{/if}
									{#each section.items as item (item.label)}
										<DropdownMenu.Item
											class="flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1 text-left text-sm select-none data-disabled:pointer-events-none data-disabled:opacity-40 data-highlighted:bg-surface-container"
											disabled={item.disabled}
											onSelect={() => choose(item)}
										>
											{#if item.icon}
												<item.icon size={16} class="shrink-0" />
											{/if}
											{item.label}
										</DropdownMenu.Item>
									{/each}
								</DropdownMenu.Group>
							{/each}
						</div>
					</div>
				{/if}
			{/snippet}
		</DropdownMenu.Content>
	</DropdownMenu.Portal>
</DropdownMenu.Root>
