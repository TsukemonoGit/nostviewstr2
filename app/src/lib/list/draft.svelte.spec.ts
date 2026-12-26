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
		const draft = new ListDraft(makeList([['d', 'mylist'], ['title', '題']]));
		draft.updateMetadata({ title: '', description: '新しい説明', image: '' });
		expect(draft.title).toBe('');
		expect(draft.description).toBe('新しい説明');
		expect(draft.dirty).toBe(true);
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
