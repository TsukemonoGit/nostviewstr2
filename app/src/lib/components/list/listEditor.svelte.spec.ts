import { describe, expect, it } from 'vitest';
import type { Event as NostrEvent } from 'nostr-tools';
import { ListEditor } from './listEditor.svelte.ts';

function makeList(...words: string[]): NostrEvent {
	return {
		id: 'list-1',
		pubkey: 'a'.repeat(64),
		created_at: 0,
		kind: 30000,
		tags: [['d', 'mylist'], ...words.map((word) => ['word', word])],
		content: '',
		sig: ''
	};
}

function makeListWithId(id: string, ...words: string[]): NostrEvent {
	return { ...makeList(...words), id };
}

function words(editor: ListEditor): string[] {
	return editor.tags.map((entry) => entry.tag[1]);
}

function uidOf(editor: ListEditor, word: string): number {
	const entry = editor.tags.find((candidate) => candidate.tag[1] === word);
	if (!entry) throw new Error(`tag not found: ${word}`);
	return entry.uid;
}

describe('ListEditor', () => {
	it('初期状態はパブリックタブで、パネルも並べ替えも開いていない', () => {
		const editor = new ListEditor(makeList('one', 'two'));

		expect(editor.tab).toBe('public');
		expect(words(editor)).toEqual(['one', 'two']);
		expect(editor.panel).toBeNull();
		expect(editor.moving).toBeNull();
		expect(editor.selectedCount).toBe(0);
	});

	it('タブを切り替えると選択・並べ替え・パネルをリセットする', () => {
		const editor = new ListEditor(makeList('one', 'two'));
		const uid = uidOf(editor, 'one');
		editor.toggleSelect(uid);
		editor.openMove([uid], null);
		editor.startReorder();

		editor.changeTab('private');

		expect(editor.tab).toBe('private');
		expect(editor.selectedCount).toBe(0);
		expect(editor.moving).toBeNull();
		expect(editor.panel).toBeNull();
	});

	it('編集パネルを開いて保存すると下書きへ反映して閉じる', () => {
		const editor = new ListEditor(makeList('one'));
		const uid = uidOf(editor, 'one');

		editor.openEdit(uid);
		expect(editor.editingEntry?.uid).toBe(uid);

		editor.saveEditingTag(['word', 'changed']);

		expect(words(editor)).toEqual(['changed']);
		expect(editor.draft.dirty).toBe(true);
		expect(editor.panel).toBeNull();
	});

	it('並べ替えを開始して差し込むと移動モードが終わる', () => {
		const editor = new ListEditor(makeList('one', 'two', 'three'));
		const one = uidOf(editor, 'one');
		const three = uidOf(editor, 'three');
		editor.openMove([one, three], null);
		expect(editor.moveEntries.map((entry) => entry.uid)).toEqual([one, three]);

		editor.startReorder();
		expect(editor.panel).toBeNull();
		expect(editor.moving).toEqual([one, three]);

		editor.insertAt(2);
		expect(editor.moving).toBeNull();
		expect(words(editor)).toEqual(['two', 'one', 'three']);
	});

	it('並べ替え中に対象を削除すると移動モードの対象から外れる', () => {
		const editor = new ListEditor(makeList('one', 'two', 'three'));
		const one = uidOf(editor, 'one');
		const two = uidOf(editor, 'two');
		editor.openMove([one], null);
		editor.startReorder();

		editor.deleteEntry(one);
		expect(editor.moving).toBeNull();

		// 複数対象のうち1件だけ消したときは残りを維持する
		const three = uidOf(editor, 'three');
		editor.openMove([two, three], null);
		editor.startReorder();
		editor.deleteEntry(two);
		expect(editor.moving).toEqual([three]);
		expect(words(editor)).toEqual(['three']);
	});

	it('反対側へ移すと移動先の末尾へ移り、選択とパネルが解除される', () => {
		const editor = new ListEditor(makeList('one', 'two', 'three'));
		const one = uidOf(editor, 'one');
		const three = uidOf(editor, 'three');
		editor.openMove([one, three], null);
		editor.toggleSelect(one);

		editor.moveToOtherSide();

		expect(words(editor)).toEqual(['two']);
		expect(editor.draft.privateTags?.map((entry) => entry.tag[1])).toEqual(['one', 'three']);
		expect(editor.selectedCount).toBe(0);
		expect(editor.panel).toBeNull();
	});

	it('選択パネルの削除で選択中のタグを消してパネルを閉じる', () => {
		const editor = new ListEditor(makeList('one', 'two', 'three'));
		editor.toggleSelect(uidOf(editor, 'one'));
		editor.toggleSelect(uidOf(editor, 'three'));
		editor.openSelection(null);

		editor.deleteSelectedAndClose();

		expect(words(editor)).toEqual(['two']);
		expect(editor.selectedCount).toBe(0);
		expect(editor.panel).toBeNull();
	});

	it('選択が空になったら選択パネルを閉じる', () => {
		const editor = new ListEditor(makeList('one'));
		const uid = uidOf(editor, 'one');
		editor.toggleSelect(uid);
		editor.openSelection(null);

		expect(editor.selectionPanel).not.toBeNull();

		editor.toggleSelect(uid);
		editor.closeEmptySelectionPanel();
		expect(editor.panel).toBeNull();
	});

	it('選択パネルから移動パネルへ uid とフォーカス先を引き継ぐ', () => {
		const editor = new ListEditor(makeList('one', 'two', 'three'));
		const one = uidOf(editor, 'one');
		const three = uidOf(editor, 'three');
		const returnTo = document.createElement('button');
		editor.toggleSelect(one);
		editor.toggleSelect(three);
		editor.openSelection(returnTo);

		editor.openMoveFromSelection();

		expect(editor.panel).toEqual({ kind: 'move', uids: [one, three], returnTo });
	});

	it('メニュー由来のパネルも開ける', () => {
		const editor = new ListEditor(makeList('one'));
		const event = makeList('one');

		editor.openAction({ kind: 'json', event }, null);
		expect(editor.panel).toEqual({ kind: 'json', event, returnTo: null });

		editor.closePanel();
		expect(editor.panel).toBeNull();
	});

	it('未変更なら元イベントの差し替えで下書きを作り直し、表示状態もリセットする', () => {
		const editor = new ListEditor(makeList('one', 'two'));
		const uid = uidOf(editor, 'one');
		editor.openEdit(uid);

		editor.syncSource(makeListWithId('list-2', 'three', 'four'));

		expect(editor.draft.sourceId).toBe('list-2');
		expect(words(editor)).toEqual(['three', 'four']);
		expect(editor.panel).toBeNull();
	});

	it('未保存の変更がある間は元イベントが差し替わっても下書きを保持し、破棄で最新の元イベントに戻す', () => {
		const editor = new ListEditor(makeList('one', 'two'));
		editor.deleteEntry(uidOf(editor, 'one'));
		expect(editor.draft.dirty).toBe(true);

		editor.syncSource(makeListWithId('list-2', 'three'));
		expect(editor.draft.sourceId).toBe('list-1');
		expect(words(editor)).toEqual(['two']);

		editor.openEdit(uidOf(editor, 'two'));
		editor.discard();

		expect(editor.draft.sourceId).toBe('list-2');
		expect(words(editor)).toEqual(['three']);
		expect(editor.draft.dirty).toBe(false);
		expect(editor.panel).toBeNull();
	});
});
