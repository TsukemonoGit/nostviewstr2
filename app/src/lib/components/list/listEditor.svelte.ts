// src/lib/components/list/listEditor.svelte.ts
// ListDetail の画面状態と操作。スクロールやフォーカス操作自体は扱わない
// （パネルを閉じた後にフォーカスを戻す要素の参照だけは panel に持つ）。
// 下書きの中身は ListDraft に任せ、ここでは「どちらのタブか」「どのパネルを開くか」
// 「並べ替え対象はどれか」といった画面の進行だけを持つ。
import { getReplaceableIdentifier, type ProfileContent } from 'applesauce-core/helpers';
import type { Event as NostrEvent } from 'nostr-tools';
import { SvelteSet } from 'svelte/reactivity';
import { ListDraft, type DraftTag } from '#lib/list/draft.svelte.ts';
import { decryptPrivateTags } from '#lib/list/private.ts';
import { publishDraft, PublishFailedError, type RelayPublishResult } from '#lib/list/publish.ts';
import { auth, requestLogin } from '#lib/nostr/auth.svelte.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';

export type ListSide = 'public' | 'private';
// 別リスト移動の結果。cancelled は権限確認などで何もせず終了した場合
export type MoveToListResult = 'moved' | 'sourceFailed' | 'cancelled';

function sameTag(a: string[], b: string[]): boolean {
	return a.length === b.length && a.every((value, index) => value === b[index]);
}

type Source = NonNullable<DraftTag['source']>;

// 元イベントから取り除く行を元の位置で特定する。
// 位置が使えない場合は値が1件だけ一致するときに限る。特定できなければ null
function findSourceUids(tags: DraftTag[], removals: Source[], samePosition: boolean) {
	const uids: number[] = [];
	for (const source of removals) {
		const at = samePosition ? tags[source.index] : undefined;
		if (at && sameTag(at.tag, source.tag)) {
			uids.push(at.uid);
			continue;
		}
		const matches = tags.filter((entry) => sameTag(entry.tag, source.tag));
		if (matches.length > 1) return null;
		if (matches.length === 1) uids.push(matches[0].uid);
	}
	return uids;
}
export type PrivateState = 'ready' | 'idle' | 'loading' | 'error' | 'notLoggedIn' | 'notOwner';
// 編集操作をブロックした理由
export type EditBlockedNotice = 'notLoggedIn' | 'notOwner';

// 書き込みの結果。トースト通知に使う。成否とリレー別結果をまとめて持つ
export type PublishOutcome =
	| { kind: 'success'; relays: RelayPublishResult[] }
	| { kind: 'failure'; error: string; relays: RelayPublishResult[] };

// 右カラムに出すパネル。同時に開くのは1枚だけ
export type DetailPanel =
	| { kind: 'edit'; uid: number }
	| { kind: 'add' }
	| { kind: 'listEdit' }
	| { kind: 'move'; uids: number[]; returnTo: HTMLElement | null }
	| { kind: 'selection'; returnTo: HTMLElement | null }
	// fromPrivate は非公開タグのメニューから開いたかどうか（ログアウト時に閉じる判定に使う）
	| { kind: 'profile'; profile: ProfileContent; returnTo: HTMLElement | null; fromPrivate: boolean }
	// どのkindのリストを見せるかは、メニューを開いた側のリストから引き継ぐ
	| {
			kind: 'userLists';
			pubkey: string;
			listKind: number;
			returnTo: HTMLElement | null;
			fromPrivate: boolean;
	  }
	| { kind: 'json'; event: NostrEvent; returnTo: HTMLElement | null; fromPrivate: boolean };

export class ListEditor {
	// 下書き。未保存の変更がある間は、元イベントが更新されても作り直さない
	draft = $state<ListDraft>()!;
	tab = $state<ListSide>('public');
	// 並べ替え（差し込み位置を選ぶモード）の対象。単体でも複数でも同じ配列で扱う
	movingUids = $state<number[] | null>(null);
	panel = $state<DetailPanel | null>(null);
	// 復号の進行状態。privateTags が null の間だけ意味を持つ
	privateDecryptStatus = $state<'idle' | 'loading' | 'error'>('idle');
	privateDecryptError = $state<string | null>(null);
	// 書き込みの進行状態
	publishStatus = $state<'idle' | 'publishing' | 'error'>('idle');
	publishError = $state<string | null>(null);
	// 送信したリレーごとの結果（応答待ちも含む）
	publishRelays = $state<RelayPublishResult[]>([]);
	// 直近の書き込み結果。通知を1回だけ出すための材料
	publishOutcome = $state<PublishOutcome | null>(null);
	// 書き込みが完了するたびに進む連番。同じ内容の通知を再表示できるようにする
	publishOutcomeSerial = $state(0);
	// 編集操作をブロックした案内。null なら表示しない
	editNotice = $state<EditBlockedNotice | null>(null);
	// 案内を出すたびに進む連番。同じ案内が続けて起きてもトーストを再表示できるようにする
	editNoticeSerial = $state(0);

	// 最後に受け取った元イベント。破棄して作り直すときの元になる
	#source: NostrEvent;
	// 復号の世代。リセットや再実行のたびに進め、切り替え前の古い結果を無効にする
	#decryptGeneration = 0;
	// 編集可否の確認中 promise。重ねて操作されてもログインUIを二重に開かない
	#editCheck: Promise<boolean> | null = null;
	// 別リスト移動の実行中。移動中の編集や同時移動を止める
	#listMoveInProgress = $state(false);

	constructor(list: NostrEvent) {
		this.#source = list;
		this.draft = new ListDraft(list);
	}

	// 元イベントの更新を反映する。未保存の変更がある間は作り直さない
	syncSource(list: NostrEvent) {
		this.#source = list;
		if (this.draft.sourceId !== list.id && !this.draft.dirty) {
			this.draft = new ListDraft(list);
			// 古い uid を参照する表示状態は下書きと一緒に無効になるのでリセットする
			this.resetTransientState();
			this.#resetPrivateDecrypt();
			this.#resetPublish();
		} else {
			// 未保存の変更を残したまま新しい元イベントを受け取った場合も、
			// 次の書き込みがそのイベントより新しくなるよう基準時刻だけ更新する
			this.draft.recordKnownCreatedAt(list.created_at);
		}
	}

	// 書き込めない理由。null なら書き込み可能
	get publishBlockedReason(): 'notLoggedIn' | 'notOwner' | null {
		if (!auth.pubkey) return 'notLoggedIn';
		if (auth.pubkey !== this.draft.pubkey) return 'notOwner';
		return null;
	}

	get canPublish(): boolean {
		return this.publishBlockedReason === null;
	}

	// 別リスト移動の実行中か。パネルを開き直してもボタンを止められるよう公開する
	get moveInProgress(): boolean {
		return this.#listMoveInProgress;
	}

	// 編集操作を始めてよいか確認する。true なら編集を続けてよい。
	// 未ログインならログインUIを開き、ログイン後に作者かどうかを判定する
	#ensureEditable(): Promise<boolean> {
		if (this.#listMoveInProgress) return Promise.resolve(false);
		if (!this.#editCheck) {
			const check = this.#checkEditable().finally(() => {
				// 別の確認が始まっていたらそちらの参照は消さない
				if (this.#editCheck === check) this.#editCheck = null;
			});
			this.#editCheck = check;
		}
		return this.#editCheck;
	}

	async #checkEditable(): Promise<boolean> {
		const pubkey = auth.pubkey ?? (await requestLogin());
		if (!pubkey) {
			this.#blockEdit('notLoggedIn');
			return false;
		}
		if (pubkey !== this.draft.pubkey) {
			this.#blockEdit('notOwner');
			return false;
		}
		this.editNotice = null;
		return true;
	}

	#blockEdit(notice: EditBlockedNotice) {
		this.editNotice = notice;
		this.editNoticeSerial++;
	}

	// 編集確認の待機中に下書きやタブが差し替わっていないか。
	// 変わっていたら待機前の uid や選択は現在の下書きを指さないため、操作を中断する
	#sameContext(draft: ListDraft, tab: ListSide): boolean {
		return this.draft === draft && this.tab === tab;
	}

	// 編集できない案内を閉じる
	dismissEditNotice() {
		this.editNotice = null;
	}

	// 画面下のドックを出すか。未保存変更か選択があれば出す。
	// 書き込み結果はトーストで通知するためドックの表示条件には含めない
	get dockVisible(): boolean {
		return this.draft.dirty || this.selectedCount > 0;
	}

	// 書き込み中の進捗。応答済みリレー数 / 対象リレー数
	get publishProgress(): { done: number; total: number } | null {
		if (this.publishRelays.length === 0) return null;
		return {
			done: this.publishRelays.filter((relay) => relay.status !== 'pending').length,
			total: this.publishRelays.length
		};
	}

	// 下書きを署名してリレーへ送信する。成功したら下書きを公開済みの状態にする
	async publish() {
		if (this.#listMoveInProgress) return;
		if (this.publishStatus === 'publishing') return;
		if (!this.draft.dirty || !this.canPublish) return;
		const draft = this.draft;
		const revision = draft.revision;
		const sentSources = draft.captureSources();
		const sentPrivate = draft.privateTags?.map((entry) => [...entry.tag]);
		this.publishStatus = 'publishing';
		this.publishError = null;
		this.publishRelays = [];
		try {
			const result = await publishDraft(draft, {
				onProgress: (relays) => {
					// 破棄や別下書きへの切り替え後に古い進捗が届いても無視する
					if (this.draft !== draft) return;
					this.publishRelays = relays;
				}
			});
			// 送信中に破棄・別下書きへ切り替わっていたら、古い結果は反映しない
			if (this.draft !== draft) return;
			// 送信中にさらに編集されていなければ公開済みとして dirty を解除する
			if (draft.revision === revision) {
				draft.markPublished(result.event);
			} else {
				// dirty は残し、基準だけ今回送信した内容へ更新する
				draft.updatePublishedBaseline(result.event, sentPrivate);
				draft.applySources(sentSources);
			}
			this.#source = result.event;
			// 楽観的にストアへ追加し、リレーからの最新イベント購読と合わせて画面に反映する
			eventStore.add(result.event);
			this.publishRelays = result.relays;
			this.publishStatus = 'idle';
			this.#setPublishOutcome({ kind: 'success', relays: result.relays });
		} catch (error) {
			if (this.draft !== draft) return;
			this.publishStatus = 'error';
			this.publishError = error instanceof Error ? error.message : '不明なエラー';
			// 全リレー拒否・応答なしの場合は、送信時点のリレー別結果を残す
			const relays = error instanceof PublishFailedError ? error.relays : [];
			if (error instanceof PublishFailedError) {
				this.publishRelays = relays;
			}
			this.#setPublishOutcome({ kind: 'failure', error: this.publishError, relays });
		}
	}

	#setPublishOutcome(outcome: PublishOutcome) {
		this.publishOutcome = outcome;
		this.publishOutcomeSerial++;
	}

	#resetPublish() {
		this.publishStatus = 'idle';
		this.publishError = null;
		this.publishRelays = [];
		this.publishOutcome = null;
	}

	// プライベートタグの表示状態。復号が必要な理由もここでまとめて判定する
	get privateState(): PrivateState {
		// contentが空なら秘密のタグはないので、ログイン状態に関係なく表示できる
		if (this.draft.privateTags !== null && !this.draft.sourceContent) return 'ready';
		if (!auth.pubkey) return 'notLoggedIn';
		if (auth.pubkey !== this.draft.pubkey) return 'notOwner';
		if (this.draft.privateTags !== null) return 'ready';
		if (this.privateDecryptStatus === 'loading') return 'loading';
		if (this.privateDecryptStatus === 'error') return 'error';
		return 'idle';
	}

	// プライベートタグを復号する。作者本人のときだけ実行できる
	async decryptPrivate() {
		const draft = this.draft;
		if (draft.privateTags !== null || this.privateDecryptStatus === 'loading') return;
		if (!auth.pubkey || auth.pubkey !== draft.pubkey) return;
		const generation = ++this.#decryptGeneration;
		this.privateDecryptStatus = 'loading';
		this.privateDecryptError = null;
		try {
			const tags = await decryptPrivateTags(draft.sourceContent);
			// 下書き・アカウント・世代が変わっていたら、切り替え前の古い結果は反映しない
			if (
				generation !== this.#decryptGeneration ||
				this.draft !== draft ||
				auth.pubkey !== draft.pubkey
			) {
				return;
			}
			draft.setPrivateTags(tags);
			this.privateDecryptStatus = 'idle';
		} catch (error) {
			if (
				generation !== this.#decryptGeneration ||
				this.draft !== draft ||
				auth.pubkey !== draft.pubkey
			) {
				return;
			}
			this.privateDecryptStatus = 'error';
			this.privateDecryptError = error instanceof Error ? error.message : '不明なエラー';
		}
	}

	// ログアウト・アカウント切り替え時に、復号済みのタグを画面から外す。
	// 未保存の変更があるときは編集を失わないよう下書きを残し、表示だけを privateState で隠す
	clearDecryptedPrivate() {
		this.#resetPrivateDecrypt();
		if (this.draft.privateTags !== null) {
			const privateUids = new SvelteSet(this.draft.privateTags.map((entry) => entry.uid));
			// 非表示になった非公開タグを参照する選択・並べ替え・パネルだけを解除する
			// （公開側で入力中のパネルや選択はログアウトでも消さない）
			this.draft.deselectTags(privateUids);
			this.removeFromMoving(privateUids);
			this.#closePrivatePanel(privateUids);
			// 未編集の平文はメモリに残さない
			if (this.draft.sourceContent && !this.draft.dirty) {
				this.draft.privateTags = null;
			}
		}
	}

	// 非公開タグを参照しているパネルだけを閉じる
	#closePrivatePanel(privateUids: SvelteSet<number>) {
		const current = this.panel;
		if (!current) return;
		if (current.kind === 'edit' && privateUids.has(current.uid)) {
			this.panel = null;
		} else if (current.kind === 'move' && current.uids.some((uid) => privateUids.has(uid))) {
			this.panel = null;
		} else if (current.kind === 'selection' && this.tab === 'private') {
			this.panel = null;
		} else if (
			(current.kind === 'profile' || current.kind === 'userLists' || current.kind === 'json') &&
			current.fromPrivate
		) {
			// 非公開タグから開いたメニューパネルは登録先などを含むため閉じる
			this.panel = null;
		}
	}

	#resetPrivateDecrypt() {
		this.#decryptGeneration += 1;
		this.privateDecryptStatus = 'idle';
		this.privateDecryptError = null;
	}

	// 表示中のタブのタグ一覧
	get tags(): DraftTag[] {
		return this.tab === 'public' ? this.draft.publicTags : (this.draft.privateTags ?? []);
	}

	// 編集中パネルの対象。対象が消えていれば undefined になる
	get editingEntry(): DraftTag | undefined {
		const current = this.panel;
		return current?.kind === 'edit'
			? this.tags.find((entry) => entry.uid === current.uid)
			: undefined;
	}

	// 移動パネルの対象（選択中のタブにあるものだけ）
	get moveEntries(): DraftTag[] {
		const current = this.panel;
		return current?.kind === 'move'
			? this.tags.filter((entry) => current.uids.includes(entry.uid))
			: [];
	}

	// 選択パネルの対象（選択中のタブにあるものだけ）
	get selectedEntries(): DraftTag[] {
		return this.tags.filter((entry) => this.draft.selected.has(entry.uid));
	}

	get selectedCount(): number {
		return this.draft.selected.size;
	}

	// 並べ替えモードの対象。空配列はモードではない扱い
	get moving(): number[] | null {
		return this.movingUids !== null && this.movingUids.length > 0 ? this.movingUids : null;
	}

	// 対象が空なら移動パネルは表示しない
	get movePanel(): Extract<DetailPanel, { kind: 'move' }> | null {
		const current = this.panel;
		return current?.kind === 'move' && this.moveEntries.length > 0 ? current : null;
	}

	// 選択が空なら選択パネルは表示しない
	get selectionPanel(): Extract<DetailPanel, { kind: 'selection' }> | null {
		const current = this.panel;
		return current?.kind === 'selection' && this.selectedEntries.length > 0 ? current : null;
	}

	// 移動モード・パネルは uid を参照するため、下書きやタブの切り替えでまとめて閉じる
	resetTransientState() {
		this.movingUids = null;
		this.panel = null;
	}

	// 削除・移動した uid を並べ替え対象から外し、空になったらモードを終える
	removeFromMoving(uids: Iterable<number>) {
		if (!this.movingUids) return;
		// 件数が多いと総当たり検索が重くなるため、ハッシュ判定の SvelteSet を使う
		// （ローカルな一時集合だが、lint の方針に合わせて素の Set は避ける）
		const targets = new SvelteSet(uids);
		const rest = this.movingUids.filter((uid) => !targets.has(uid));
		this.movingUids = rest.length > 0 ? rest : null;
	}

	changeTab(next: ListSide) {
		if (this.#listMoveInProgress) return;
		if (next === this.tab) return;
		this.tab = next;
		// 選択はタブをまたがない。移動モードやパネルもタブ切り替えで閉じる
		this.resetTransientState();
		this.draft.clearSelection();
	}

	async insertAt(index: number) {
		if (!this.moving) return;
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		// 確認中に並べ替えモードが終わっていたら反映しない
		if (!this.moving) return;
		this.draft.moveTags(this.moving, this.tab, index);
		this.movingUids = null;
	}

	cancelMove() {
		this.movingUids = null;
	}

	async selectAll() {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		this.draft.selectTags(this.tags.map((entry) => entry.uid));
	}

	clearSelection() {
		this.draft.clearSelection();
	}

	async toggleSelect(uid: number) {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		// 確認中に対象行が消えていたら選択しない
		if (!this.tags.some((entry) => entry.uid === uid)) return;
		this.draft.toggleSelect(uid);
	}

	async deleteEntry(uid: number) {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		if (!this.tags.some((entry) => entry.uid === uid)) return;
		this.removeFromMoving([uid]);
		this.draft.deleteTags([uid]);
	}

	async deleteSelected() {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		this.#deleteSelectedTags();
	}

	// 選択パネルの削除操作。削除したらパネルも閉じる
	async deleteSelectedAndClose() {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		this.#deleteSelectedTags();
		this.panel = null;
	}

	#deleteSelectedTags() {
		this.removeFromMoving(this.draft.selected);
		this.draft.deleteTags([...this.draft.selected]);
	}

	// 最後の1件を解除したら選択パネルも閉じる（選択0件では開いている意味がない）
	closeEmptySelectionPanel() {
		if (this.panel?.kind === 'selection' && this.selectedCount === 0) {
			this.panel = null;
		}
	}

	async startReorder() {
		if (this.moveEntries.length === 0) return;
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		const entries = this.moveEntries;
		if (entries.length === 0) return;
		this.movingUids = entries.map((entry) => entry.uid);
		this.panel = null;
	}

	// 移動パネルから反対側（public/private）の末尾へ移す
	async moveToOtherSide() {
		if (this.moveEntries.length === 0) return;
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		const entries = this.moveEntries;
		if (entries.length === 0) return;
		const toSide = this.tab === 'public' ? 'private' : 'public';
		const uids = entries.map((entry) => entry.uid);
		for (const uid of uids) this.draft.moveToSide(uid, toSide);
		this.draft.deselectTags(uids);
		this.removeFromMoving(uids);
		this.panel = null;
	}

	#canStartListMove(): boolean {
		return !this.#listMoveInProgress && this.publishStatus !== 'publishing';
	}

	#moveEntriesUnchanged(entries: { uid: number; tag: string[] }[]): boolean {
		const tags = this.tags;
		return entries.every((entry) => {
			const current = tags.find((candidate) => candidate.uid === entry.uid);
			return current !== undefined && sameTag(current.tag, entry.tag);
		});
	}

	// 移動対象を元イベントから取り除いた、元リスト書き込み用の下書きを作る。
	// 未保存の別編集を巻き込まないよう、現在の下書きではなく最後に公開したイベントを基にする
	async #sourceDraftWithout(entries: { source?: Source }[]): Promise<{
		draft: ListDraft;
		changed: boolean;
		privateBaseline?: string[][] | null;
	} | null> {
		const draft = new ListDraft(this.#source);
		const publicRemovals: Source[] = [];
		const privateRemovals: Source[] = [];
		// 下書きの基準と元イベントが同じなら、元の位置をそのまま使える
		const samePosition = this.draft.sourceId === this.#source.id;
		for (const entry of entries) {
			if (!entry.source) continue;
			if (entry.source.side === 'public') publicRemovals.push(entry.source);
			else privateRemovals.push(entry.source);
		}
		let changed = false;
		let privateBaseline: string[][] | null | undefined;
		if (privateRemovals.length > 0) {
			const baseline = this.#source.content ? await decryptPrivateTags(this.#source.content) : [];
			draft.setPrivateTags(baseline);
			const uids = findSourceUids(draft.privateTags ?? [], privateRemovals, samePosition);
			if (!uids) return null;
			if (uids.length > 0) {
				draft.deleteTags(uids);
				changed = true;
				privateBaseline = (draft.privateTags ?? []).map((entry) => [...entry.tag]);
			}
		}
		if (publicRemovals.length > 0) {
			const uids = findSourceUids(draft.publicTags, publicRemovals, samePosition);
			if (!uids) return null;
			if (uids.length > 0) {
				draft.deleteTags(uids);
				changed = true;
			}
		}
		return { draft, changed, privateBaseline };
	}

	// 移動パネルから、同じ作者の別リストへタグを移す。
	// 移動先への書き込みが成功した場合だけ、元のリストから取り除いて書き込む。
	// 移動先に失敗した場合は元のリストを一切変更しない
	async moveToAnotherList(target: NostrEvent): Promise<MoveToListResult> {
		if (this.moveEntries.length === 0) return 'cancelled';
		if (!this.#canStartListMove()) return 'cancelled';
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return 'cancelled';
		if (!this.#canStartListMove()) return 'cancelled';
		if (!this.#sameContext(draft, tab)) return 'cancelled';
		if (this.moveEntries.length === 0) return 'cancelled';
		// 自分自身へは移動できない
		if (
			target.kind === draft.kind &&
			target.pubkey === draft.pubkey &&
			(getReplaceableIdentifier(target) ?? '') === draft.identifier
		) {
			return 'cancelled';
		}

		this.#listMoveInProgress = true;
		try {
			const entries = this.moveEntries.map((entry) => ({
				uid: entry.uid,
				tag: [...entry.tag],
				source: entry.source ? { ...entry.source, tag: [...entry.source.tag] } : undefined
			}));
			const keepContext = () =>
				this.#sameContext(draft, tab) && this.#moveEntriesUnchanged(entries);

			const targetDraft = new ListDraft(target);
			// 非公開タグを移す場合は、移動先の非公開タグも復号してから追記する
			if (tab === 'private' && target.content) {
				const decrypted = await decryptPrivateTags(target.content);
				targetDraft.setPrivateTags(decrypted);
			}
			if (!keepContext()) return 'cancelled';
			const sourcePlan = await this.#sourceDraftWithout(entries);
			if (!keepContext()) return 'cancelled';
			if (!sourcePlan) {
				this.#setPublishOutcome({
					kind: 'failure',
					error: '同じタグが複数あり対象の行を特定できないため、移動を中止しました',
					relays: []
				});
				return 'cancelled';
			}
			for (const entry of entries) {
				const length =
					tab === 'public' ? targetDraft.publicTags.length : (targetDraft.privateTags?.length ?? 0);
				targetDraft.insertTag(tab, length, entry.tag);
			}

			// 先に移動先へ書き込む。ここで失敗した場合は元のリストに触れない
			const result = await publishDraft(targetDraft);
			eventStore.add(result.event);
			if (!keepContext()) return 'cancelled';

			// 移動先の書き込みが成功したら、元のリストから取り除く
			const hadUnsavedChanges = draft.dirty;
			const samePosition = draft.sourceId === this.#source.id;
			const uids = entries.map((entry) => entry.uid);
			draft.deleteTags(uids);
			this.removeFromMoving(uids);
			this.panel = null;
			if (!sourcePlan.changed) return 'moved';

			try {
				const sourceResult = await publishDraft(sourcePlan.draft);
				eventStore.add(sourceResult.event);
				this.#source = sourceResult.event;
				// 下書きが差し替わっていたら、古い結果は反映しない
				if (this.draft !== draft) return 'moved';
				// 移動前から別の未保存変更があった場合は、それを残したまま基準だけ更新する
				if (hadUnsavedChanges) {
					draft.updatePublishedBaseline(sourceResult.event, sourcePlan.privateBaseline);
					draft.shiftSources(
						samePosition ? entries.flatMap((entry) => (entry.source ? [entry.source] : [])) : null
					);
				} else {
					draft.markPublished(sourceResult.event);
				}
				this.publishStatus = 'idle';
				this.publishError = null;
				this.publishRelays = sourceResult.relays;
				this.#setPublishOutcome({ kind: 'success', relays: sourceResult.relays });
				return 'moved';
			} catch (error) {
				if (this.draft !== draft) return 'sourceFailed';
				this.publishStatus = 'error';
				this.publishError = error instanceof Error ? error.message : '不明なエラー';
				const relays = error instanceof PublishFailedError ? error.relays : [];
				if (error instanceof PublishFailedError) this.publishRelays = relays;
				this.#setPublishOutcome({ kind: 'failure', error: this.publishError, relays });
				return 'sourceFailed';
			}
		} finally {
			this.#listMoveInProgress = false;
		}
	}

	// 編集パネルの適用。下書きへ反映してパネルを閉じる
	async saveEditingTag(tag: string[]) {
		if (!this.editingEntry) return;
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		// 確認中にパネルが閉じられた場合は反映しない
		const entry = this.editingEntry;
		if (!entry) return;
		this.draft.updateTag(entry.uid, tag);
		this.panel = null;
	}

	// 選択パネルから移動パネルへ。選択中の uid をまとめて並べ替え・側移動の対象にする
	async openMoveFromSelection() {
		const current = this.selectionPanel;
		if (!current) return;
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		// 確認中に選択パネルが閉じられた場合は開かない
		const panel = this.selectionPanel;
		if (!panel) return;
		this.panel = {
			kind: 'move',
			uids: this.selectedEntries.map((entry) => entry.uid),
			returnTo: panel.returnTo
		};
	}

	async openListEdit() {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		this.panel = { kind: 'listEdit' };
	}

	// タグ追加パネルを開く。プライベートタブでは復号済みのときだけ追加できる
	async openAdd() {
		const draft = this.draft;
		const tab = this.tab;
		if (tab === 'private' && draft.privateTags === null) return;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		if (tab === 'private' && draft.privateTags === null) return;
		this.panel = { kind: 'add' };
	}

	// 追加パネルの適用。下書きの表示中のタブの末尾へ追加してパネルを閉じる
	async addTag(tag: string[]): Promise<boolean> {
		const draft = this.draft;
		const tab = this.tab;
		if (tab === 'private' && draft.privateTags === null) return false;
		if (!(await this.#ensureEditable())) return false;
		if (!this.#sameContext(draft, tab)) return false;
		if (tab === 'private' && draft.privateTags === null) return false;
		this.draft.insertTag(tab, this.tags.length, tag);
		this.panel = null;
		return true;
	}

	async openEdit(uid: number) {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		if (!this.tags.some((entry) => entry.uid === uid)) return;
		this.panel = { kind: 'edit', uid };
	}

	async openMove(uids: number[], returnTo: HTMLElement | null) {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		this.panel = { kind: 'move', uids, returnTo };
	}

	async openSelection(returnTo: HTMLElement | null) {
		const draft = this.draft;
		const tab = this.tab;
		if (!(await this.#ensureEditable())) return;
		if (!this.#sameContext(draft, tab)) return;
		this.panel = { kind: 'selection', returnTo };
	}

	// タグカードのメニューから開くパネル（プロフィール・リスト一覧・生JSON）
	openAction(action: TagMenuAction, returnTo: HTMLElement | null) {
		const fromPrivate = this.tab === 'private';
		if (action.kind === 'userLists') {
			this.panel = { ...action, listKind: this.draft.kind, returnTo, fromPrivate };
			return;
		}
		this.panel = { ...action, returnTo, fromPrivate };
	}

	closePanel() {
		this.panel = null;
	}

	// 未保存の変更をすべて捨てて、最後に受け取った元イベントから作り直す
	discard() {
		if (this.#listMoveInProgress) return;
		this.resetTransientState();
		this.draft = new ListDraft(this.#source);
		this.#resetPrivateDecrypt();
		this.#resetPublish();
	}
}
