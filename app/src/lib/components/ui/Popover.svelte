<!-- src/lib/components/ui/Popover.svelte -->
<!-- 汎用ポップオーバー。トリガーの下に中身を出す。
     開閉・配置・キー操作・フォーカス管理は Bits UI の Popover に任せる -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Popover } from 'bits-ui';
	import { fade } from 'svelte/transition';

	let {
		label,
		triggerClass = '',
		trigger,
		children
	}: {
		label: string;
		triggerClass?: string;
		trigger: Snippet;
		children: Snippet;
	} = $props();
</script>

<Popover.Root>
	<Popover.Trigger class={triggerClass} aria-label={label}>
		{@render trigger()}
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content forceMount side="bottom" align="end" sideOffset={4} collisionPadding={8}>
			{#snippet child({ wrapperProps, props, open })}
				{#if open}
					<div {...wrapperProps}>
						<div
							{...props}
							transition:fade={{ duration: 120 }}
							class="z-50 max-h-[70dvh] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-outline-variant bg-surface p-4 text-on-surface shadow-lg"
							aria-label={label}
						>
							{@render children()}
						</div>
					</div>
				{/if}
			{/snippet}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
