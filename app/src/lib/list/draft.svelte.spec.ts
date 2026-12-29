import { describe, expect, it } from 'vitest';
import type { Event as NostrEvent } from 'nostr-tools';
import { ListDraft } from './draft.svelte.ts';

function makeList(tags: string[][], content = ''): NostrEvent {
	return {
		id: 'list-1',
		pubkey: 'a'.repeat(64),
		created_at: 0,
		kind: 30000,
		tags,
		content,
		sig: ''
	};
}

function makeDraft(...words: string[]) {
	return new ListDraft(makeList([['d', 'mylist'], ...words.map((word) => ['word', word])]));
}

function uidOf(draft: ListDraft, word: string): number {
	const entry = draft.publicTags.find((t) => t.tag[1] === word);
	if (!entry) throw new Error(`tag not found: ${word}`);
	return entry.uid;
}

describe('ListDraft', () => {
	it('moveTags は複数タグをリスト順のまま指定位置へまとめて差し込む', () => {
		const draft = makeDraft('one', 'two', 'three', 'four');
		// 渡す順がリスト順で逆でも、結果は元のリスト順を保つ
		draft.moveTags([uidOf(draft, 'four'), uidOf(draft, 'two')], 'public', 0);

		expect(draft.publicTags.map((t) => t.tag[1])).toEqual(['two', 'four', 'one', 'three']);
		expect(draft.dirty).toBe(true);
	});

	it('moveTags は位置が変わらないときは dirty にしない', () => {
		const draft = makeDraft('one', 'two', 'three');
		draft.moveTags([uidOf(draft, 'one'), uidOf(draft, 'two')], 'public', 2);

		expect(draft.publicTags.map((t) => t.tag[1])).toEqual(['one', 'two', 'three']);
		expect(draft.dirty).toBe(false);
	});

	it('moveTag は単体でも従来どおり差し込める', () => {
		const draft = makeDraft('one', 'two', 'three');
		draft.moveTag(uidOf(draft, 'three'), 'public', 0);

		expect(draft.publicTags.map((t) => t.tag[1])).toEqual(['three', 'one', 'two']);
	});

	it('deleteTags は削除したタグを選択からも外す', () => {
		const draft = makeDraft('one', 'two', 'three');
		draft.selectTags(draft.publicTags.map((t) => t.uid));
		draft.deleteTags([uidOf(draft, 'two')]);

		expect(draft.publicTags.map((t) => t.tag[1])).toEqual(['one', 'three']);
		expect([...draft.selected]).toEqual([uidOf(draft, 'one'), uidOf(draft, 'three')]);
		expect(draft.dirty).toBe(true);
	});

	it('updateMetadata は同じ値では dirty にしない', () => {
		const draft = new ListDraft(
			makeList([
				['d', 'mylist'],
				['title', '題'],
				['description', '説明'],
				['image', 'https://example.com/a.png']
			])
		);
		draft.updateMetadata({
			title: '題',
			description: '説明',
			image: 'https://example.com/a.png'
		});
		expect(draft.dirty).toBe(false);
	});

	it('updateMetadata は変更と空欄化を反映して dirty にする', () => {
		const draft = new ListDraft(
			makeList([
				['d', 'mylist'],
				['title', '題']
			])
		);
		draft.updateMetadata({ title: '', description: '新しい説明', image: '' });
		expect(draft.title).toBe('');
		expect(draft.description).toBe('新しい説明');
		expect(draft.dirty).toBe(true);
	});

	it('moveToSide は対象を反対側の末尾へ移して dirty にする', () => {
		const draft = makeDraft('one', 'two', 'three');
		const two = uidOf(draft, 'two');
		draft.moveToSide(two, 'private');

		expect(draft.publicTags.map((t) => t.tag[1])).toEqual(['one', 'three']);
		expect(draft.privateTags?.map((t) => t.tag[1])).toEqual(['two']);
		expect(draft.dirty).toBe(true);
	});

	it('moveToSide は未復号のプライベートタグがあるとき操作を拒否する', () => {
		const draft = new ListDraft(
			makeList(
				[
					['d', 'mylist'],
					['word', 'one']
				],
				'encrypted'
			)
		);

		expect(() => draft.moveToSide(draft.publicTags[0].uid, 'private')).toThrow();
		expect(draft.dirty).toBe(false);
	});

	it('updateTag は内容が同じなら dirty にせず、変われば反映する', () => {
		const draft = makeDraft('one');
		const uid = uidOf(draft, 'one');

		draft.updateTag(uid, ['word', 'one']);
		expect(draft.dirty).toBe(false);

		draft.updateTag(uid, ['word', 'changed']);
		expect(draft.publicTags.map((t) => t.tag[1])).toEqual(['changed']);
		expect(draft.dirty).toBe(true);
	});

	it('revision は編集のたびに進み、内容が同じ変更では進まない', () => {
		const draft = makeDraft('one');
		const one = draft.publicTags[0];
		expect(draft.revision).toBe(0);

		draft.updateTag(one.uid, ['word', 'one']);
		draft.toggleSelect(one.uid);
		expect(draft.revision).toBe(0);

		draft.updateTag(one.uid, ['word', 'changed']);
		expect(draft.revision).toBe(1);
		draft.updateMetadata({ title: '題', description: '', image: '' });
		expect(draft.revision).toBe(2);
		draft.updateMetadata({ title: '題', description: '', image: '' });
		expect(draft.revision).toBe(2);
	});

	it('privateChanged は復号した非公開タグを編集したときだけ true になる', () => {
		const draft = new ListDraft(
			makeList(
				[
					['word', 'one'],
					['word', 'two']
				],
				'cipher'
			)
		);
		// 未復号のうちは変更なし扱い（元のcontentを使い回す）
		expect(draft.privateChanged).toBe(false);

		draft.setPrivateTags([
			['word', 'secret'],
			['emoji', 'cat']
		]);
		expect(draft.privateChanged).toBe(false);

		// 公開側だけの編集では privateChanged は変わらない
		draft.updateTag(draft.publicTags[0].uid, ['word', 'changed']);
		expect(draft.privateChanged).toBe(false);

		// 非公開タグの序盤を同じ内容で更新しても変わらない
		const secret = draft.privateTags![0];
		draft.updateTag(secret.uid, ['word', 'secret']);
		expect(draft.privateChanged).toBe(false);

		// 内容が変わると privateChanged になる
		draft.updateTag(secret.uid, ['word', 'secret-changed']);
		expect(draft.privateChanged).toBe(true);
	});

	it('markPublished で dirty を解除し、次の編集から再び差分として扱う', () => {
		const draft = new ListDraft(
			makeList(
				[
					['d', 'mylist'],
					['word', 'one']
				],
				'old-cipher'
			)
		);
		draft.setPrivateTags([['word', 'secret']]);
		draft.updateTag(draft.privateTags![0].uid, ['word', 'secret-2']);
		draft.updateMetadata({ title: '更新後', description: '', image: '' });
		expect(draft.dirty).toBe(true);
		expect(draft.privateChanged).toBe(true);

		expect(draft.sourceCreatedAt).toBe(0);
		const published: NostrEvent = {
			...makeList([], 'new-cipher'),
			id: 'published-id',
			created_at: 500
		};
		draft.markPublished(published);

		expect(draft.sourceId).toBe('published-id');
		expect(draft.sourceContent).toBe('new-cipher');
		expect(draft.sourceCreatedAt).toBe(500);
		expect(draft.dirty).toBe(false);
		expect(draft.privateChanged).toBe(false);

		draft.updateTag(draft.privateTags![0].uid, ['word', 'secret-3']);
		expect(draft.dirty).toBe(true);
		expect(draft.privateChanged).toBe(true);
	});

	it('recordKnownCreatedAt はより新しい時刻だけを基準に反映する', () => {
		const draft = makeDraft('one');
		expect(draft.sourceCreatedAt).toBe(0);

		draft.recordKnownCreatedAt(300);
		expect(draft.sourceCreatedAt).toBe(300);

		draft.recordKnownCreatedAt(200);
		expect(draft.sourceCreatedAt).toBe(300);
	});

	it('selectTags / deselectTags / clearSelection で選択を操作できる', () => {
		const draft = makeDraft('one', 'two', 'three');
		const [one, two, three] = draft.publicTags.map((t) => t.uid);

		draft.selectTags([one, two]);
		expect([...draft.selected]).toEqual([one, two]);

		draft.deselectTags([one]);
		expect([...draft.selected]).toEqual([two]);

		draft.clearSelection();
		expect(draft.selected.size).toBe(0);

		draft.selectTags([three]);
		expect([...draft.selected]).toEqual([three]);
	});
});
