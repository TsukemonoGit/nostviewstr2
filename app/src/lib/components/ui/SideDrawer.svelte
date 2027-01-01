<!-- src/lib/components/ui/SideDrawer.svelte -->
<!-- 左端から出るドロワー。フォーカス管理・Escape・外側クリックは Bits UI の Dialog に任せる -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Dialog } from 'bits-ui';
	import { X } from '@lucide/svelte';

	let {
		open = $bindable(false),
		label,
		children
	}: {
		open?: boolean;
		label: string;
		children: Snippet;
	} = $props();
</script>

<Dialog.Root bind:open>
	<Dialog.Portal>
		<Dialog.Overlay class="drawer-overlay fixed inset-0 z-40 bg-black/30" />
		<Dialog.Content
			class="drawer-content fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-outline-variant bg-surface text-on-surface shadow-lg"
		>
			<div class="flex items-center justify-between gap-2 p-3">
				<Dialog.Title class="font-semibold">{label}</Dialog.Title>
				<Dialog.Close class="rounded p-2" aria-label="閉じる">
					<X size={20} />
				</Dialog.Close>
			</div>
			<div
				class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
			>
				{@render children()}
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

<style>
	:global(.drawer-content[data-state='open']) {
		animation: drawer-in 200ms ease-out;
	}
	:global(.drawer-content[data-state='closed']) {
		animation: drawer-out 150ms ease-in forwards;
	}
	:global(.drawer-overlay[data-state='open']) {
		animation: drawer-fade-in 200ms ease-out;
	}
	:global(.drawer-overlay[data-state='closed']) {
		animation: drawer-fade-out 150ms ease-in forwards;
	}

	@keyframes -global-drawer-in {
		from {
			transform: translateX(-100%);
		}
	}
	@keyframes -global-drawer-out {
		to {
			transform: translateX(-100%);
		}
	}
	@keyframes -global-drawer-fade-in {
		from {
			opacity: 0;
		}
	}
	@keyframes -global-drawer-fade-out {
		to {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		:global(.drawer-content),
		:global(.drawer-overlay) {
			animation: none !important;
		}
	}
</style>
