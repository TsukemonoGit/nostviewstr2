<!-- src/lib/components/list/panels/ListPanelHost.svelte -->
<!-- 右カラムのパネル切り替え。開いているパネルは常に1枚だけ -->
<script lang="ts">
	import ListHeaderEditPanel from '#lib/components/list/panels/ListHeaderEditPanel.svelte';
	import TagEditPanel from '#lib/components/list/panels/TagEditPanel.svelte';
	import TagAddPanel from '#lib/components/list/panels/TagAddPanel.svelte';
	import MovePanel from '#lib/components/list/panels/MovePanel.svelte';
	import SelectionPanel from '#lib/components/list/panels/SelectionPanel.svelte';
	import ProfilePanel from '#lib/components/list/panels/ProfilePanel.svelte';
	import UserListsPanel from '#lib/components/list/panels/UserListsPanel.svelte';
	import JsonPanel from '#lib/components/list/panels/JsonPanel.svelte';
	import type { Event as NostrEvent } from 'nostr-tools';
	import type { ListEditor } from '#lib/components/list/listEditor.svelte.ts';

	let {
		editor,
		onjump
	}: {
		editor: ListEditor;
		// 選択パネルから一覧の該当行へフォーカスを移す
		onjump: (uid: number) => void;
	} = $props();

	// テンプレートで繰り返し参照するので、ここでまとめて購読する
	const panel = $derived(editor.panel);
	const editingEntry = $derived(editor.editingEntry);
	const moveEntries = $derived(editor.moveEntries);
	const movePanel = $derived(editor.movePanel);
	const selectedEntries = $derived(editor.selectedEntries);
	const selectionPanel = $derived(editor.selectionPanel);
	const privateState = $derived(editor.privateState);
</script>

<!-- PCの右カラム。パネルが閉じていても幅を確保する -->
<div class="xl:sticky xl:top-20">
	{#key panel}
		{#if panel?.kind === 'listEdit'}
			<ListHeaderEditPanel draft={editor.draft} onclose={() => editor.closePanel()} />
		{/if}

		{#if editingEntry}
			<TagEditPanel
				entry={editingEntry}
				onclose={() => editor.closePanel()}
				onsave={(tag: string[]) => void editor.saveEditingTag(tag)}
			/>
		{/if}

		{#if panel?.kind === 'add'}
			<TagAddPanel
				existingTags={editor.tags.map((entry) => entry.tag)}
				onclose={() => editor.closePanel()}
				onadd={(tag: string[]) => void editor.addTag(tag)}
			/>
		{/if}

		{#if movePanel}
			<MovePanel
				side={editor.tab}
				count={moveEntries.length}
				canMoveToSide={privateState === 'ready'}
				{privateState}
				privateError={editor.privateDecryptError}
				moveInProgress={editor.moveInProgress}
				kind={editor.draft.kind}
				pubkey={editor.draft.pubkey}
				identifier={editor.draft.identifier}
				returnTo={movePanel.returnTo}
				onclose={() => editor.closePanel()}
				onreorder={() => void editor.startReorder()}
				onmovetoside={() => void editor.moveToOtherSide()}
				onretryprivate={() => void editor.decryptPrivate()}
				onmovetolist={(list: NostrEvent) => editor.moveToAnotherList(list)}
			/>
		{/if}

		{#if selectionPanel}
			<SelectionPanel
				entries={selectedEntries}
				returnTo={selectionPanel.returnTo}
				onclose={() => editor.closePanel()}
				ondeselect={(uid: number) => void editor.toggleSelect(uid)}
				onjump={(uid: number) => onjump(uid)}
				onmove={() => void editor.openMoveFromSelection()}
				ondelete={() => void editor.deleteSelectedAndClose()}
			/>
		{/if}

		{#if panel?.kind === 'profile'}
			<ProfilePanel
				profile={panel.profile}
				returnTo={panel.returnTo}
				onclose={() => editor.closePanel()}
			/>
		{:else if panel?.kind === 'userLists'}
			<UserListsPanel
				pubkey={panel.pubkey}
				kind={panel.listKind}
				returnTo={panel.returnTo}
				onclose={() => editor.closePanel()}
			/>
		{:else if panel?.kind === 'json'}
			<JsonPanel
				event={panel.event}
				returnTo={panel.returnTo}
				onclose={() => editor.closePanel()}
			/>
		{/if}
	{/key}
</div>
