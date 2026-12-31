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
		contentClass = 'w-80 p-4',
		trigger,
		children
	}: {
		label: string;
		triggerClass?: string;
		contentClass?: string;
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
							class="z-50 max-h-[70dvh] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-2xl border border-outline-variant/80 bg-surface text-on-surface shadow-lg {contentClass}"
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
