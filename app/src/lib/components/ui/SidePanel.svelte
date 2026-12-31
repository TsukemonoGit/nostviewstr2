<!-- src/lib/components/ui/SidePanel.svelte -->
<!-- 汎用パネル外側。PC（lg以上）では右カラム内の非モーダル表示、それ未満では下シート。
     フォーカス管理・Escape・外側クリックは Bits UI の Dialog に任せる。中身は呼び出し側 -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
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

	// Tailwind の xl と同じ値にする
	const desktop = new MediaQuery('(min-width: 80rem)');
	// returnTo がない場合の戻し先（PCのみ使用）
	const opener = document.activeElement as HTMLElement | null;

	let content = $state<HTMLDivElement | null>(null);

	$effect(() => {
		if (!content) return;
		// 入力欄を優先する。なければ Dialog の既定（最初のフォーカス可能要素）に任せる
		content.querySelector<HTMLElement>('input:not(:disabled)')?.focus();
	});

	function handleCloseAutoFocus(event: Event) {
		const active = document.activeElement;
		// PCでは、パネル外の別要素へ移った後はフォーカスを奪わない
		if (desktop.current && active !== document.body && !content?.contains(active)) {
			event.preventDefault();
			return;
		}
		// 呼び出し元が戻し先を指定している場合はトリガーへ戻す
		const target = returnTo ?? (desktop.current ? opener : null);
		if (target?.isConnected) {
			event.preventDefault();
			target.focus();
		}
	}
</script>

<Dialog.Root
	open={true}
	onOpenChange={(open) => {
		if (!open) onclose();
	}}
>
	<Dialog.Portal disabled={desktop.current}>
		{#if !desktop.current}
			<Dialog.Overlay class="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
		{/if}
		<Dialog.Content
			bind:ref={content}
			class="fixed inset-x-0 bottom-0 z-50 max-h-[78dvh] overflow-y-auto rounded-t-2xl border border-outline-variant/80 bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-on-surface shadow-2xl xl:static xl:max-h-[calc(100dvh-6rem)] xl:rounded-2xl xl:p-5 xl:pb-5 xl:shadow-sm"
			aria-label={label}
			trapFocus={!desktop.current}
			preventScroll={!desktop.current}
			interactOutsideBehavior={desktop.current ? 'ignore' : 'close'}
			preventBodyPointerEvents={false}
			onCloseAutoFocus={handleCloseAutoFocus}
		>
			<div
				class="mx-auto mb-3 h-1 w-10 rounded-full bg-outline-variant xl:hidden"
				aria-hidden="true"
			></div>
			{@render children()}
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
