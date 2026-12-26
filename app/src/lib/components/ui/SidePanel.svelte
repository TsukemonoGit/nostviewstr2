<!-- src/lib/components/ui/SidePanel.svelte -->
<!-- 汎用パネル外側。PCでは右パネル、スマホでは下シート。
     モーダル表示・フォーカス管理・Escape・外側クリックは Bits UI の Dialog に任せる。中身は呼び出し側 -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Dialog } from 'bits-ui';

	let {
		label,
		returnTo = null,
		onclose,
		children
	}: {
		label: string;
		returnTo?: HTMLElement | null;
		onclose: () => void;
		children: Snippet;
	} = $props();

	let content = $state<HTMLDivElement | null>(null);

	$effect(() => {
		if (!content) return;
		// 入力欄を優先する。なければ Dialog の既定（最初のフォーカス可能要素）に任せる
		content.querySelector<HTMLElement>('input:not(:disabled)')?.focus();
	});

	function handleCloseAutoFocus(event: Event) {
		// 呼び出し元が戻し先を指定している場合はトリガーへ戻す
		if (returnTo?.isConnected) {
			event.preventDefault();
			returnTo.focus();
		}
	}
</script>

<Dialog.Root
	open={true}
	onOpenChange={(open) => {
		if (!open) onclose();
	}}
>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-40 bg-black/30" />
		<Dialog.Content
			bind:ref={content}
			class="fixed inset-x-0 bottom-0 z-50 max-h-[70vh] overflow-y-auto rounded-t-xl border border-outline-variant bg-surface p-4 text-on-surface shadow-lg md:inset-x-auto md:top-0 md:right-0 md:bottom-0 md:max-h-none md:w-80 md:rounded-none"
			aria-label={label}
			onCloseAutoFocus={handleCloseAutoFocus}
		>
			{@render children()}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
