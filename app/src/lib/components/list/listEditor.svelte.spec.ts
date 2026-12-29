import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Event as NostrEvent } from 'nostr-tools';
import { auth } from '#lib/nostr/auth.svelte.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import { PublishFailedError, type PublishOptions, type PublishResult } from '#lib/list/publish.ts';
import { ListEditor } from './listEditor.svelte.ts';

const publishMock = vi.hoisted(() => ({
	publishDraft: vi.fn()
}));

vi.mock('#lib/list/publish.ts', async (importOriginal) => {
	const actual = await importOriginal<typeof import('#lib/list/publish.ts')>();
	return { ...actual, publishDraft: publishMock.publishDraft };
});

const OWNER = 'a'.repeat(64);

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

function makePrivateList(content: string, ...words: string[]): NostrEvent {
	return { ...makeList(...words), content };
}

function stubDecrypt(decrypt: (pubkey: string, ciphertext: string) => Promise<string>) {
	// private.ts は window.nostr を読む。browser では globalThis === window
	vi.stubGlobal('nostr', { nip44: { encrypt: vi.fn(), decrypt } });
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
	afterEach(() => {
		auth.pubkey = undefined;
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		publishMock.publishDraft.mockReset();
	});

	function makeDirty(editor: ListEditor) {
		editor.draft.updateMetadata({ title: '題', description: '', image: '' });
	}

	function makePublishedEvent(): NostrEvent {
		return { ...makeList('one'), id: 'published-id', content: 'new-cipher', created_at: 700 };
	}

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
		expect(editor.panel).toEqual({ kind: 'json', event, returnTo: null, fromPrivate: false });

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

	it('作者本人はプライベートタグを復号でき、下書きを dirty にしない', async () => {
		auth.pubkey = OWNER;
		const decrypt = vi.fn().mockResolvedValue('[["word","secret"]]');
		stubDecrypt(decrypt);
		const editor = new ListEditor(makePrivateList('cipher', 'one'));

		expect(editor.privateState).toBe('idle');
		await editor.decryptPrivate();

		expect(decrypt).toHaveBeenCalledWith(OWNER, 'cipher');
		expect(editor.privateState).toBe('ready');
		expect(editor.draft.privateTags?.map((entry) => entry.tag[1])).toEqual(['secret']);
		expect(editor.draft.dirty).toBe(false);
	});

	it('復号に失敗したらエラー状態になり、再試行で復号できる', async () => {
		auth.pubkey = OWNER;
		const decrypt = vi
			.fn()
			.mockRejectedValueOnce(new Error('復号に失敗'))
			.mockResolvedValueOnce('[["word","secret"]]');
		stubDecrypt(decrypt);
		const editor = new ListEditor(makePrivateList('cipher', 'one'));

		await editor.decryptPrivate();
		expect(editor.privateState).toBe('error');
		expect(editor.privateDecryptError).toBe('復号に失敗');
		expect(editor.draft.privateTags).toBeNull();

		await editor.decryptPrivate();
		expect(editor.privateState).toBe('ready');
		expect(editor.privateDecryptError).toBeNull();
		expect(editor.draft.privateTags?.map((entry) => entry.tag[1])).toEqual(['secret']);
	});

	it('未ログインや他人のリストでは復号せず状態を返す', async () => {
		const decrypt = vi.fn();
		stubDecrypt(decrypt);
		const editor = new ListEditor(makePrivateList('cipher'));

		expect(editor.privateState).toBe('notLoggedIn');
		await editor.decryptPrivate();
		expect(decrypt).not.toHaveBeenCalled();

		auth.pubkey = 'b'.repeat(64);
		expect(editor.privateState).toBe('notOwner');
		await editor.decryptPrivate();
		expect(decrypt).not.toHaveBeenCalled();
	});

	it('復号中に元イベントが差し替わったら古い結果を反映しない', async () => {
		auth.pubkey = OWNER;
		let resolveDecrypt!: (value: string) => void;
		const decrypt = vi.fn(
			() =>
				new Promise<string>((resolve) => {
					resolveDecrypt = resolve;
				})
		);
		stubDecrypt(decrypt);
		const editor = new ListEditor(makePrivateList('old-cipher', 'one'));

		const pending = editor.decryptPrivate();
		expect(editor.privateState).toBe('loading');

		editor.syncSource({ ...makePrivateList('new-cipher', 'two'), id: 'list-2' });
		expect(editor.privateState).toBe('idle');
		resolveDecrypt('[["word","old-secret"]]');
		await pending;

		expect(editor.draft.sourceId).toBe('list-2');
		expect(editor.draft.privateTags).toBeNull();
		expect(editor.privateState).toBe('idle');
	});

	it('復号中にアカウントが切り替わったら結果を反映しない', async () => {
		auth.pubkey = OWNER;
		let resolveDecrypt!: (value: string) => void;
		const decrypt = vi.fn(
			() =>
				new Promise<string>((resolve) => {
					resolveDecrypt = resolve;
				})
		);
		stubDecrypt(decrypt);
		const editor = new ListEditor(makePrivateList('cipher', 'one'));

		const pending = editor.decryptPrivate();
		auth.pubkey = 'b'.repeat(64);
		resolveDecrypt('[["word","secret"]]');
		await pending;

		expect(editor.draft.privateTags).toBeNull();
		expect(editor.privateState).toBe('notOwner');
	});

	it('復号後にアカウントが切り替わったら復号済みタグを破棄する', async () => {
		auth.pubkey = OWNER;
		stubDecrypt(vi.fn().mockResolvedValue('[["word","secret"]]'));
		const editor = new ListEditor(makePrivateList('cipher', 'one'));

		await editor.decryptPrivate();
		expect(editor.privateState).toBe('ready');

		auth.pubkey = 'b'.repeat(64);
		editor.clearDecryptedPrivate();

		expect(editor.draft.privateTags).toBeNull();
		expect(editor.privateState).toBe('notOwner');
	});

	it('未保存のプライベート編集はアカウント切替後も保持し、作者に戻ると表示できる', async () => {
		auth.pubkey = OWNER;
		stubDecrypt(vi.fn().mockResolvedValue('[["word","secret"],["word","other"]]'));
		const editor = new ListEditor(makePrivateList('cipher', 'one'));
		await editor.decryptPrivate();

		// プライベート側を編集して未保存の変更を作る
		editor.changeTab('private');
		editor.openEdit(uidOf(editor, 'secret'));
		editor.saveEditingTag(['word', 'edited']);
		expect(editor.draft.dirty).toBe(true);

		auth.pubkey = 'b'.repeat(64);
		editor.clearDecryptedPrivate();

		// 表示は隠れるが下書きの編集は残る
		expect(editor.privateState).toBe('notOwner');
		expect(editor.draft.privateTags?.map((entry) => entry.tag[1])).toEqual(['edited', 'other']);

		// 作者に戻すと編集済みの内容がそのまま表示される
		auth.pubkey = OWNER;
		expect(editor.privateState).toBe('ready');
		expect(editor.tags.map((entry) => entry.tag[1])).toEqual(['edited', 'other']);
	});

	it('切り替え前に始まった復号の結果は、再ログイン後の復号や編集を上書きしない', async () => {
		auth.pubkey = OWNER;
		let resolveFirst!: (value: string) => void;
		let resolveSecond!: (value: string) => void;
		const decrypt = vi
			.fn()
			.mockImplementationOnce(
				() =>
					new Promise<string>((resolve) => {
						resolveFirst = resolve;
					})
			)
			.mockImplementationOnce(
				() =>
					new Promise<string>((resolve) => {
						resolveSecond = resolve;
					})
			);
		stubDecrypt(decrypt);
		const editor = new ListEditor(makePrivateList('cipher', 'one'));

		const first = editor.decryptPrivate();
		auth.pubkey = 'b'.repeat(64);
		editor.clearDecryptedPrivate();
		auth.pubkey = OWNER;
		const second = editor.decryptPrivate();

		resolveSecond('[["word","new"]]');
		await second;
		editor.changeTab('private');
		editor.openEdit(uidOf(editor, 'new'));
		editor.saveEditingTag(['word', 'edited']);

		// 先に始まった古い復号が後から終わっても、新しい結果と編集を上書きしない
		resolveFirst('[["word","old"]]');
		await first;

		expect(editor.draft.privateTags?.map((entry) => entry.tag[1])).toEqual(['edited']);
	});

	it('アカウント切替でタグを外すとき、選択・並べ替え・パネルも解除する', async () => {
		auth.pubkey = OWNER;
		stubDecrypt(vi.fn().mockResolvedValue('[["word","secret"]]'));
		const editor = new ListEditor(makePrivateList('cipher', 'one'));
		await editor.decryptPrivate();
		editor.changeTab('private');
		const uid = uidOf(editor, 'secret');
		editor.toggleSelect(uid);
		editor.openMove([uid], null);
		editor.startReorder();
		editor.openEdit(uid);
		expect(editor.selectedCount).toBe(1);
		expect(editor.moving).toEqual([uid]);
		expect(editor.panel).not.toBeNull();

		auth.pubkey = 'b'.repeat(64);
		editor.clearDecryptedPrivate();

		expect(editor.selectedCount).toBe(0);
		expect(editor.moving).toBeNull();
		expect(editor.panel).toBeNull();
		expect(editor.draft.privateTags).toBeNull();
	});

	it('ログアウト時は公開側の選択とパネルを残し、非公開タグだけ解除する', async () => {
		auth.pubkey = OWNER;
		stubDecrypt(vi.fn().mockResolvedValue('[["word","secret"]]'));
		const editor = new ListEditor(makePrivateList('cipher', 'alpha'));
		await editor.decryptPrivate();

		// 公開タブで公開タグを選択し、編集パネルを開いて入力中の状態にする
		const publicUid = uidOf(editor, 'alpha');
		editor.toggleSelect(publicUid);
		editor.openEdit(publicUid);

		auth.pubkey = 'b'.repeat(64);
		editor.clearDecryptedPrivate();

		// 公開側の選択・パネルは維持される
		expect(editor.panel).toEqual({ kind: 'edit', uid: publicUid });
		expect(editor.selectedCount).toBe(1);
		expect(editor.draft.privateTags).toBeNull();
		expect(editor.privateState).toBe('notOwner');
	});

	it('未ログイン・他人のリストは書き込み不可で、publish は何もしない', async () => {
		const editor = new ListEditor(makeList('one'));
		makeDirty(editor);

		auth.pubkey = undefined;
		expect(editor.publishBlockedReason).toBe('notLoggedIn');
		expect(editor.canPublish).toBe(false);
		await editor.publish();

		auth.pubkey = 'b'.repeat(64);
		expect(editor.publishBlockedReason).toBe('notOwner');
		expect(editor.canPublish).toBe(false);
		await editor.publish();

		expect(publishMock.publishDraft).not.toHaveBeenCalled();
		expect(editor.draft.dirty).toBe(true);
		expect(editor.publishRelays).toEqual([]);
	});

	it('書き込みに成功すると dirty を解除し、リレー別結果を保持する', async () => {
		auth.pubkey = OWNER;
		const addSpy = vi.spyOn(eventStore, 'add').mockImplementation((event) => event);
		let resolvePublish!: (result: PublishResult) => void;
		publishMock.publishDraft.mockImplementation(
			(_draft: unknown, options?: PublishOptions) =>
				new Promise<PublishResult>((resolve) => {
					options?.onProgress?.([
						{ url: 'wss://relay-a.example', status: 'pending' },
						{ url: 'wss://relay-b.example', status: 'pending' }
					]);
					resolvePublish = resolve;
				})
		);
		const editor = new ListEditor(makeList('one'));
		makeDirty(editor);

		const promise = editor.publish();
		expect(editor.publishStatus).toBe('publishing');
		expect(editor.publishProgress).toEqual({ done: 0, total: 2 });

		const event = makePublishedEvent();
		resolvePublish({
			event,
			relays: [
				{ url: 'wss://relay-a.example', status: 'ok' },
				{ url: 'wss://relay-b.example', status: 'rejected', notice: 'blocked' }
			]
		});
		await promise;

		expect(editor.publishStatus).toBe('idle');
		expect(editor.publishError).toBeNull();
		expect(editor.draft.dirty).toBe(false);
		expect(editor.draft.sourceId).toBe('published-id');
		expect(editor.draft.sourceContent).toBe('new-cipher');
		expect(editor.draft.sourceCreatedAt).toBe(700);
		expect(editor.publishRelays).toEqual([
			{ url: 'wss://relay-a.example', status: 'ok' },
			{ url: 'wss://relay-b.example', status: 'rejected', notice: 'blocked' }
		]);
		expect(editor.publishProgress).toEqual({ done: 2, total: 2 });
		expect(addSpy).toHaveBeenCalledWith(event);
		// dirty が解けてもリレー別結果を表示する間はドックを出す
		expect(editor.dockVisible).toBe(true);

		editor.dismissPublishRelays();
		expect(editor.publishRelays).toEqual([]);
		expect(editor.dockVisible).toBe(false);
	});

	it('全リレー失敗時は未保存のままエラーとリレー別結果を残す', async () => {
		auth.pubkey = OWNER;
		const relays = [
			{ url: 'wss://relay-a.example', status: 'rejected' as const, notice: 'blocked' },
			{ url: 'wss://relay-b.example', status: 'timeout' as const }
		];
		publishMock.publishDraft.mockRejectedValue(
			new PublishFailedError('すべてのリレーに拒否されました', relays)
		);
		const editor = new ListEditor(makeList('one'));
		makeDirty(editor);

		await editor.publish();

		expect(editor.publishStatus).toBe('error');
		expect(editor.publishError).toBe('すべてのリレーに拒否されました');
		expect(editor.publishRelays).toEqual(relays);
		expect(editor.draft.dirty).toBe(true);

		// 破棄すると書き込み状態もリセットされる
		editor.discard();
		expect(editor.publishStatus).toBe('idle');
		expect(editor.publishError).toBeNull();
		expect(editor.publishRelays).toEqual([]);
	});

	it('送信中にさらに編集された場合は dirty を残し、未保存の変更を失わない', async () => {
		auth.pubkey = OWNER;
		const addSpy = vi.spyOn(eventStore, 'add').mockImplementation((event) => event);
		let resolvePublish!: (result: PublishResult) => void;
		publishMock.publishDraft.mockImplementation(
			() =>
				new Promise<PublishResult>((resolve) => {
					resolvePublish = resolve;
				})
		);
		const editor = new ListEditor(makeList('one'));
		makeDirty(editor);

		const promise = editor.publish();
		// 送信中に追加入力
		editor.draft.updateMetadata({ title: 'さらに変更', description: '', image: '' });
		const event = makePublishedEvent();
		resolvePublish({
			event,
			relays: [{ url: 'wss://relay-a.example', status: 'ok' }]
		});
		await promise;

		expect(editor.publishStatus).toBe('idle');
		expect(editor.draft.dirty).toBe(true);
		expect(editor.draft.sourceId).toBe('list-1');
		// dirty は残るが、次の書き込みが今回のイベントより新しくなるよう時刻は反映する
		expect(editor.draft.sourceCreatedAt).toBe(700);
		expect(addSpy).toHaveBeenCalledWith(event);
	});

	it('未保存の変更がある間に新しい元イベントが届いたら、書き込みの基準時刻を更新する', () => {
		const editor = new ListEditor(makeList('one'));
		makeDirty(editor);

		editor.syncSource({ ...makeListWithId('list-2', 'one'), created_at: 900 });

		// 下書きの編集は保持したまま、次回の書き込みが最新イベントより新しくなる
		expect(editor.draft.sourceId).toBe('list-1');
		expect(editor.draft.dirty).toBe(true);
		expect(editor.draft.sourceCreatedAt).toBe(900);
	});

	it('アカウント切替で非公開タグから開いたメニューパネルを閉じる', async () => {
		auth.pubkey = OWNER;
		stubDecrypt(vi.fn().mockResolvedValue('[["p","deadbeef"]]'));
		const editor = new ListEditor(makePrivateList('cipher', 'alpha'));
		await editor.decryptPrivate();
		editor.changeTab('private');
		editor.openAction({ kind: 'userLists', pubkey: 'deadbeef' }, null);
		expect(editor.panel).not.toBeNull();

		auth.pubkey = 'b'.repeat(64);
		editor.clearDecryptedPrivate();

		// 非公開タグの登録先が残らないよう閉じる
		expect(editor.panel).toBeNull();
	});
});
