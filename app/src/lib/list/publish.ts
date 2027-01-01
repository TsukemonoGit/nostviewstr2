// src/lib/list/publish.ts
// 下書きの書き込み（署名・送信）。
// 書き込みボタンを押したときにここを呼ぶ。
// 署名できるか・リスト作者と同一ユーザーかの判定もここで行う。
//
// 手順:
// 1. tags = draft.buildPublicTags()
// 2. content = プライベート側をいじっていなければ draft.sourceContent のまま。
//    いじっていれば encryptPrivateTags(privateTags) で作り直す
// 3. kind / tags / content でイベントを組み立て、署名してリレーへ送る
// 4. リレーごとに OK / 拒否 / 応答なし を集め、1件以上 OK なら成功とする
import type { Event as NostrEvent } from 'nostr-tools';
import type { EventSigner } from 'rx-nostr';
import { auth } from '#lib/nostr/auth.svelte.ts';
import { getRxNostr } from '#lib/nostr/rx-nostr.ts';
import type { ListDraft } from './draft.svelte.ts';
import { encryptPrivateTags } from './private.ts';

// 書き込み結果のリレー状態。pending は送信直後〜応答待ち
export type RelayPublishStatus = 'pending' | 'ok' | 'rejected' | 'timeout';

export interface RelayPublishResult {
	url: string;
	status: RelayPublishStatus;
	// リレーが返した notice（成功時の情報メモや拒否理由）
	notice?: string;
}

export interface PublishResult {
	event: NostrEvent;
	relays: RelayPublishResult[];
}

export interface PublishOptions {
	// OK が返らないリレーを「応答なし」とみなすまでの時間
	timeoutMs?: number;
	// 応答が届くたびに現在のリレー一覧を通知する
	onProgress?: (relays: RelayPublishResult[]) => void;
	// 新規作成で存在確認した書き込み先。確認後に設定が変わった場合は発行しない
	checkedWriteRelays?: string[];
}

// 応答待ちの既定時間。rx-nostr 既定の30秒だと長すぎるためここで区切る
const DEFAULT_TIMEOUT_MS = 10_000;

// 全リレーから OK が得られなかったときのエラー。
// UI でリレー別結果を表示できるよう、送信時点の結果を保持する
export class PublishFailedError extends Error {
	readonly relays: RelayPublishResult[];

	constructor(message: string, relays: RelayPublishResult[]) {
		super(message);
		this.name = 'PublishFailedError';
		this.relays = relays;
	}
}

function requireSigner(): NonNullable<Window['nostr']> {
	const nostr = typeof window === 'undefined' ? undefined : window.nostr;
	if (!nostr) {
		throw new Error('署名機能（window.nostr）が利用できません');
	}
	if (typeof nostr.signEvent !== 'function') {
		throw new Error('署名機能（window.nostr.signEvent）が利用できません');
	}
	return nostr;
}

// 書き込み時点の下書き。最初のawait（暗号化）より前に同期でコピーし、
// 待っている間にタグが移動されても公開側と非公開側が食い違わないようにする
interface DraftSnapshot {
	kind: number;
	pubkey: string;
	tags: string[][];
	sourceContent: string;
	sourceCreatedAt: number;
	privateChanged: boolean;
	privateTags: string[][] | null;
}

function snapshotDraft(draft: ListDraft): DraftSnapshot {
	return {
		kind: draft.kind,
		pubkey: draft.pubkey,
		tags: draft.buildPublicTags(),
		sourceContent: draft.sourceContent,
		sourceCreatedAt: draft.sourceCreatedAt,
		privateChanged: draft.privateChanged,
		privateTags: draft.privateTags?.map((entry) => [...entry.tag]) ?? null
	};
}

// スナップショットからイベントの内容を組み立てる。
// プライベート側を触っていなければ元のcontentを使い回す
async function buildContent(snapshot: DraftSnapshot): Promise<string> {
	if (!snapshot.privateChanged) return snapshot.sourceContent;
	if (snapshot.privateTags === null) {
		throw new Error('プライベートタグが未復号のため書き込めません');
	}
	return encryptPrivateTags(snapshot.privateTags);
}

function cloneRelays(relays: RelayPublishResult[]): RelayPublishResult[] {
	return relays.map((relay) => ({ ...relay }));
}

// 下書きを署名してリレーへ送信し、署名済みイベントとリレー別結果を返す。
// 成功条件は「1件以上のリレーから OK true が返ること」。
// 全リレー拒否・応答なしの場合は PublishFailedError を投げる。
export async function publishDraft(
	draft: ListDraft,
	options: PublishOptions = {}
): Promise<PublishResult> {
	if (!auth.pubkey) {
		throw new Error('ログインしていないため書き込めません');
	}
	if (auth.pubkey !== draft.pubkey) {
		throw new Error('このリストの作者ではないため書き込めません');
	}
	const nostr = requireSigner();
	const rxNostr = getRxNostr();
	const writableRelays = Object.keys(rxNostr.getDefaultRelays({ filter: 'write-all' }));
	if (writableRelays.length === 0) {
		throw new Error('書き込み先のリレーが設定されていません');
	}
	const checkedWriteRelays = options.checkedWriteRelays;
	if (
		checkedWriteRelays &&
		(writableRelays.length !== checkedWriteRelays.length ||
			writableRelays.some((relay) => !checkedWriteRelays.includes(relay)))
	) {
		throw new Error('リレー設定が変更されました。もう一度お試しください');
	}

	const snapshot = snapshotDraft(draft);
	const content = await buildContent(snapshot);
	// 端末時計が遅れていても元イベントより新しいイベントになるようにする
	const unsigned = {
		kind: snapshot.kind,
		tags: snapshot.tags,
		content,
		created_at: Math.max(Math.floor(Date.now() / 1000), snapshot.sourceCreatedAt + 1)
	};
	const signed = await nostr.signEvent(unsigned);
	if (!signed || signed.pubkey !== snapshot.pubkey || !signed.id || !signed.sig) {
		throw new Error('署名結果が正しくありません');
	}

	// 署名済みイベントをそのまま送る（signEventを再度呼ばないための固定signer）
	const signer = {
		signEvent: () => Promise.resolve(signed),
		getPublicKey: () => Promise.resolve(signed.pubkey)
	} as EventSigner;

	// 応答待ちのリレーも含めて一覧にする
	const relays: RelayPublishResult[] = writableRelays.map((url) => ({
		url,
		status: 'pending'
	}));
	const notify = () => options.onProgress?.(cloneRelays(relays));
	notify();

	// タイムアウトは署名完了後から数える（NIP-07の署名待ちを含めない）。
	// 署名は上で済ませてあり、ここでは送信のみを行う。
	const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

	return new Promise<PublishResult>((resolve, reject) => {
		let settled = false;
		const handles: {
			timer?: ReturnType<typeof setTimeout>;
			subscription?: { unsubscribe: () => void };
		} = {};

		// タイムアウト・全リレー完了時に、未応答をタイムアウトへ確定して結果を返す
		const finish = (transportError?: unknown) => {
			if (settled) return;
			settled = true;
			if (handles.timer !== undefined) clearTimeout(handles.timer);
			handles.subscription?.unsubscribe();
			if (transportError !== undefined) {
				for (const relay of relays) {
					if (relay.status === 'pending') {
						relay.status = 'timeout';
						relay.notice = transportError instanceof Error ? transportError.message : undefined;
					}
				}
				notify();
				reject(
					new PublishFailedError(
						transportError instanceof Error
							? transportError.message
							: 'リレーへの送信に失敗しました',
						cloneRelays(relays)
					)
				);
				return;
			}

			for (const relay of relays) {
				if (relay.status === 'pending') relay.status = 'timeout';
			}
			notify();
			const finalRelays = cloneRelays(relays);
			const okCount = finalRelays.filter((relay) => relay.status === 'ok').length;
			if (okCount > 0) {
				resolve({ event: signed, relays: finalRelays });
			} else if (finalRelays.some((relay) => relay.status === 'rejected')) {
				reject(new PublishFailedError('すべてのリレーに拒否されました', finalRelays));
			} else {
				reject(new PublishFailedError('リレーから応答がありませんでした', finalRelays));
			}
		};

		handles.timer = setTimeout(() => finish(), timeoutMs);
		// 署名待ちの間にリレー設定が変わっても、結果一覧と同じリレーだけへ送る
		handles.subscription = rxNostr
			.send(signed, { signer, completeOn: 'all-ok', on: { relays: writableRelays } })
			.subscribe({
				next: (packet) => {
					// auth-required の途中応答（done: false）は確定結果ではないので待つ
					if (!packet.done) return;
					let relay = relays.find((candidate) => candidate.url === packet.from);
					if (!relay) {
						relay = { url: packet.from, status: 'pending' };
						relays.push(relay);
					}
					relay.status = packet.ok ? 'ok' : 'rejected';
					relay.notice = packet.notice;
					notify();
				},
				error: (error: unknown) => finish(error),
				complete: () => finish()
			});
	});
}
