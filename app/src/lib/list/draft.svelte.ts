// src/lib/list/draft.svelte.ts
// リスト編集の下書き。画面の形（レイアウト）を知らない状態・操作だけを持つ。
// 書き込み（署名・送信）はここではやらない。書く場所は publish.ts。
// プライベートタグの復号・暗号化は private.ts に任せ、呼び出し元が setPrivateTags で反映する。
// 未復号の間は privateTags が null になり、側移動などの操作はできない。
// 公開側だけの編集では復号せず、sourceContent をそのまま付け直す。
import { getReplaceableIdentifier, getTagValue } from 'applesauce-core/helpers';
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import type { Event as NostrEvent } from 'nostr-tools';

export type DraftTag = {
	uid: number;
	tag: string[];
	// 元イベントにあったタグの位置と値。新しく追加したタグには無い。
	// 元リストだけを書き換えるとき、編集後の値ではなく元の値を特定するために使う
	source?: { side: 'public' | 'private'; index: number; tag: string[] };
};

let nextUid = 1;
const toDraftTags = (tags: string[][], side: 'public' | 'private'): DraftTag[] =>
	tags.map((tag, index) => ({
		uid: nextUid++,
		tag: [...tag],
		source: { side, index, tag: [...tag] }
	}));

// ヘッダー行きのメタ情報タグ。それ以外がリストの中身
const METADATA_TAGS = new Set(['d', 'title', 'description', 'image']);

// リストのメタ情報タグかどうか。集計側からも同じ判定を使えるように公開する
export function isMetadataTag(tagName: string): boolean {
	return METADATA_TAGS.has(tagName);
}

export class ListDraft {
	// 元イベントの識別。別イベントに切り替わったら作り直す。
	// 書き込み成功時は公開イベントの内容へ更新する
	sourceId: string;
	readonly kind: number;
	readonly pubkey: string;
	readonly identifier: string;
	// 元イベントのcontent（暗号化済みプライベートタグ）。
	// プライベート側をいじらない書き込みでは、これをそのまま付け直す。
	// 書き込み後は空→暗号文に変わるため、$stateでprivateStateの依存を更新する
	sourceContent = $state('');
	// 元イベントのcreated_at。書き込みでは必ずこれより新しい時刻を使う
	sourceCreatedAt: number;

	title = $state('');
	description = $state('');
	image = $state('');

	publicTags = $state<DraftTag[]>([]);
	// null = まだ復号していない。空配列 = プライベートは空
	privateTags = $state<DraftTag[] | null>(null);

	selected = $state<SvelteSet<number>>(new SvelteSet());
	dirty = $state(false);

	// 編集の世代。書き込み中にさらに編集されたかを判定する
	#revision = 0;
	// 復号した時点の非公開タグの JSON。未復号なら null（content が空なら空配列）
	#originalPrivateJson: string | null;

	constructor(list: NostrEvent) {
		this.sourceId = list.id;
		this.kind = list.kind;
		this.pubkey = list.pubkey;
		this.identifier = getReplaceableIdentifier(list) ?? '';
		this.sourceContent = list.content;
		this.sourceCreatedAt = list.created_at;
		this.title = getTagValue(list, 'title') ?? '';
		this.description = getTagValue(list, 'description') ?? '';
		this.image = getTagValue(list, 'image') ?? '';
		this.publicTags = toDraftTags(
			list.tags.filter((tag) => !isMetadataTag(tag[0])),
			'public'
		);
		// contentが空ならプライベートは空（復号不要）。ある場合は復号するまでnull
		this.privateTags = list.content ? null : [];
		this.#originalPrivateJson = list.content ? null : '[]';
	}

	// 編集が増えるたびに進む番号
	get revision(): number {
		return this.#revision;
	}

	// 復号した時点から非公開タグが変更されたか。未復号なら変更なし扱い
	get privateChanged(): boolean {
		if (this.privateTags === null || this.#originalPrivateJson === null) return false;
		const current = JSON.stringify(this.privateTags.map((entry) => entry.tag));
		return current !== this.#originalPrivateJson;
	}

	updateMetadata(meta: { title: string; description: string; image: string }) {
		if (
			this.title === meta.title &&
			this.description === meta.description &&
			this.image === meta.image
		)
			return;
		this.title = meta.title;
		this.description = meta.description;
		this.image = meta.image;
		this.#touch();
	}

	#touch() {
		this.dirty = true;
		this.#revision += 1;
	}

	toggleSelect(uid: number) {
		const next = new SvelteSet(this.selected);
		if (next.has(uid)) next.delete(uid);
		else next.add(uid);
		this.selected = next;
	}

	selectTags(uids: Iterable<number>) {
		const next = new SvelteSet(this.selected);
		for (const uid of uids) next.add(uid);
		this.selected = next;
	}

	deselectTags(uids: Iterable<number>) {
		const targets = new SvelteSet(uids);
		this.selected = new SvelteSet([...this.selected].filter((uid) => !targets.has(uid)));
	}

	clearSelection() {
		this.selected = new SvelteSet();
	}

	deleteTags(uids: Iterable<number>) {
		const targets = new SvelteSet(uids);
		this.publicTags = this.publicTags.filter((t) => !targets.has(t.uid));
		if (this.privateTags) {
			this.privateTags = this.privateTags.filter((t) => !targets.has(t.uid));
		}
		this.deselectTags(targets);
		this.#touch();
	}

	// 対象を、同じ側（public/private）の指定位置へ差し込む
	moveTag(uid: number, side: 'public' | 'private', insertIndex: number) {
		this.moveTags([uid], side, insertIndex);
	}

	// 複数タグをひとかたまりとして同じ側の指定位置へ差し込む。
	// 元のリスト順を保ち、insertIndex は元のリスト基準の差し込み位置
	moveTags(uids: Iterable<number>, side: 'public' | 'private', insertIndex: number) {
		const tags = side === 'public' ? this.publicTags : this.privateTags;
		if (!tags) return;
		const targets = new SvelteSet(uids);
		const group = tags.filter((t) => targets.has(t.uid));
		if (group.length === 0) return;
		const rest = tags.filter((t) => !targets.has(t.uid));
		// 差し込み位置より前に残る対象外の件数が、詰め直したあとの挿入先
		const to = tags.slice(0, insertIndex).filter((t) => !targets.has(t.uid)).length;
		const next = [...rest];
		next.splice(to, 0, ...group);
		// 位置が変わらない場合は不要な dirty にしない
		if (next.length === tags.length && next.every((t, i) => t.uid === tags[i].uid)) return;
		if (side === 'public') this.publicTags = next;
		else this.privateTags = next;
		this.#touch();
	}

	insertTag(side: 'public' | 'private', insertIndex: number, tag: string[]) {
		const entry: DraftTag = { uid: nextUid++, tag: [...tag] };
		if (side === 'public') {
			const next = [...this.publicTags];
			next.splice(insertIndex, 0, entry);
			this.publicTags = next;
		} else {
			// 未復号（null）の間は、元の内容を失うので操作しない
			if (this.privateTags === null) throw new Error('プライベートタグが未復号です');
			const next = [...this.privateTags];
			next.splice(insertIndex, 0, entry);
			this.privateTags = next;
		}
		this.#touch();
		return entry;
	}

	// パブリック⇄プライベート移動
	moveToSide(uid: number, toSide: 'public' | 'private') {
		// 未復号（null）の間は、元の内容を失うので操作しない
		if (this.privateTags === null) throw new Error('プライベートタグが未復号です');
		const fromSide = toSide === 'public' ? 'private' : 'public';
		const from = fromSide === 'public' ? this.publicTags : this.privateTags;
		const index = from.findIndex((t) => t.uid === uid);
		if (index === -1) return;
		const entry = from[index];
		// $state の配列を直接 splice せず、新しい配列に置き換える
		const rest = [...from.slice(0, index), ...from.slice(index + 1)];
		const to = toSide === 'public' ? this.publicTags : this.privateTags;
		if (fromSide === 'public') this.publicTags = rest;
		else this.privateTags = rest;
		if (toSide === 'public') this.publicTags = [...to, entry];
		else this.privateTags = [...to, entry];
		this.#touch();
	}

	updateTag(uid: number, tag: string[]) {
		let changed = false;
		const apply = (tags: DraftTag[]) =>
			tags.map((t) => {
				if (t.uid !== uid) return t;
				const same =
					t.tag.length === tag.length && t.tag.every((value, index) => value === tag[index]);
				if (same) return t;
				changed = true;
				return { ...t, uid, tag: [...tag] };
			});
		const publicTags = apply(this.publicTags);
		const privateTags = this.privateTags ? apply(this.privateTags) : this.privateTags;
		if (!changed) return;
		this.publicTags = publicTags;
		this.privateTags = privateTags;
		this.#touch();
	}

	setPrivateTags(tags: string[][]) {
		this.privateTags = toDraftTags(tags, 'private');
		// 復号直後の内容を「変更なし」の基準として覚えておく
		this.#originalPrivateJson = JSON.stringify(tags);
	}

	// 書き込みや受信したイベントの時刻を記録する。
	// 既存の基準より新しければ更新し、次の書き込みが必ずそれを上回るようにする
	recordKnownCreatedAt(createdAt: number) {
		if (createdAt > this.sourceCreatedAt) {
			this.sourceCreatedAt = createdAt;
		}
	}

	// 送信する時点のタグを控える。書き込み中に編集された場合の基準更新に使う
	captureSources() {
		const sources = new SvelteMap<number, NonNullable<DraftTag['source']>>();
		this.publicTags.forEach(({ uid, tag }, index) =>
			sources.set(uid, { side: 'public', index, tag: [...tag] })
		);
		this.privateTags?.forEach(({ uid, tag }, index) =>
			sources.set(uid, { side: 'private', index, tag: [...tag] })
		);
		return sources;
	}

	// 送信した内容をタグの基準にする。現在の値は変えない
	applySources(sources: ReturnType<ListDraft['captureSources']>) {
		const apply = (entry: DraftTag) => ({
			...entry,
			source: sources.get(entry.uid) ?? entry.source
		});
		this.publicTags = this.publicTags.map(apply);
		if (this.privateTags !== null) this.privateTags = this.privateTags.map(apply);
	}

	// 元リストから行を取り除いて公開した後、残った行の元位置を詰める。
	// removed が null なら位置は不明（-1）にする
	shiftSources(removed: { side: 'public' | 'private'; index: number }[] | null) {
		const apply = (entry: DraftTag): DraftTag => {
			const source = entry.source;
			if (!source) return entry;
			const index =
				removed === null || source.index < 0
					? -1
					: source.index -
						removed.filter((r) => r.side === source.side && r.index < source.index).length;
			return { ...entry, source: { ...source, index } };
		};
		this.publicTags = this.publicTags.map(apply);
		if (this.privateTags !== null) this.privateTags = this.privateTags.map(apply);
	}

	// 公開済みイベントと同じ内容になったタグを、次の基準として記録する
	#syncSourceTags() {
		this.publicTags = this.publicTags.map((entry, index) => ({
			...entry,
			source: { side: 'public', index, tag: [...entry.tag] }
		}));
		if (this.privateTags !== null) {
			this.privateTags = this.privateTags.map((entry, index) => ({
				...entry,
				source: { side: 'private', index, tag: [...entry.tag] }
			}));
		}
	}

	// 書き込み成功後に、公開イベントの内容を下書きの基準へ反映する
	markPublished(event: NostrEvent) {
		this.sourceId = event.id;
		this.sourceContent = event.content;
		this.recordKnownCreatedAt(event.created_at);
		this.dirty = false;
		if (this.privateTags !== null) {
			this.#originalPrivateJson = JSON.stringify(this.privateTags.map((entry) => entry.tag));
		}
		this.#syncSourceTags();
	}

	// 別の操作で元イベントだけを書き込んだとき、未保存の編集を残したまま基準だけ更新する。
	// privateBaseline を渡した場合は、その内容を非公開タグの基準として覚え直す
	updatePublishedBaseline(event: NostrEvent, privateBaseline?: string[][] | null) {
		this.sourceId = event.id;
		this.sourceContent = event.content;
		this.recordKnownCreatedAt(event.created_at);
		if (privateBaseline !== undefined) {
			this.#originalPrivateJson = privateBaseline === null ? null : JSON.stringify(privateBaseline);
		}
	}

	// 書き込み用に組み立てるタグ（メタ情報＋パブリック）
	buildPublicTags(): string[][] {
		const tags: string[][] = [];
		if (this.identifier) tags.push(['d', this.identifier]);
		if (this.title) tags.push(['title', this.title]);
		if (this.description) tags.push(['description', this.description]);
		if (this.image) tags.push(['image', this.image]);
		tags.push(...this.publicTags.map((t) => [...t.tag]));
		return tags;
	}
}
