<!-- src/lib/components/list/dock/ListDock.svelte -->
<!-- 画面下に固定するドック。未保存バーと複数選択バーをここにまとめる -->
<script lang="ts">
	import UnsavedBar from '#lib/components/list/dock/UnsavedBar.svelte';
	import PublishResultBar from '#lib/components/list/dock/PublishResultBar.svelte';
	import SelectionBar from '#lib/components/list/dock/SelectionBar.svelte';
	import type { ListEditor } from '#lib/components/list/listEditor.svelte.ts';

	let {
		editor,
		dockHeight = $bindable(0)
	}: {
		editor: ListEditor;
		// 実高さを親へ返し、リスト末尾の余白確保に使ってもらう
		dockHeight?: number;
	} = $props();
</script>

<!-- リストの長さに関係なく同じ位置に出るよう画面下に固定する。
     最終行が隠れないよう、ListDetail 側にこのドックの高さ分の余白を確保する -->
<div
	class="fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)]"
	bind:clientHeight={dockHeight}
>
	{#if editor.publishStatus !== 'publishing' && editor.publishRelays.length > 0}
		<PublishResultBar relays={editor.publishRelays} onclose={() => editor.dismissPublishRelays()} />
	{/if}
	{#if editor.draft.dirty}
		<UnsavedBar
			ondiscard={() => editor.discard()}
			onpublish={() => void editor.publish()}
			publishing={editor.publishStatus === 'publishing'}
			progress={editor.publishProgress}
			error={editor.publishError}
			blockedReason={editor.publishBlockedReason}
		/>
	{/if}
	{#if editor.selectedCount > 0}
		<SelectionBar
			count={editor.selectedCount}
			onselectall={() => void editor.selectAll()}
			onclearall={() => editor.clearSelection()}
			onexecute={(returnTo: HTMLElement) => void editor.openSelection(returnTo)}
		/>
	{/if}
</div>
