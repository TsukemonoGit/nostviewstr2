import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Event as NostrEvent } from 'nostr-tools';
import { auth } from '#lib/nostr/auth.svelte.ts';
import { ListDraft } from './draft.svelte.ts';
import { publishDraft, PublishFailedError, type RelayPublishResult } from './publish.ts';

const PUBKEY = 'a'.repeat(64);
const OTHER = 'b'.repeat(64);

// rx-nostr は実通信せず、送信結果のパケットをテストから流し込む
type TestObserver = {
	next: (packet: { from: string; ok: boolean; notice?: string; done: boolean }) => void;
	error: (error: unknown) => void;
	complete: () => void;
};

type FixedSigner = {
	signEvent: (params: unknown) => Promise<NostrEvent>;
	getPublicKey: () => Promise<string>;
};

type SendOptions = {
	completeOn?: string;
	signer?: FixedSigner;
	on?: { relays?: string[] };
};

type FakeRx = Record<string, unknown>;

const mockState = vi.hoisted((): { rx: FakeRx | undefined } => ({
	rx: undefined
}));

vi.mock('#lib/nostr/rx-nostr.ts', () => ({
	getRxNostr: () => mockState.rx
}));

function makeSource(overrides: Partial<NostrEvent> = {}): NostrEvent {
	return {
		id: 'old-id',
		pubkey: PUBKEY,
		created_at: 100,
		kind: 30000,
		tags: [
			['d', 'mylist'],
			['title', '題'],
			['word', 'alpha']
		],
		content: '',
		sig: 'old-sig',
		...overrides
	};
}

function makeSigned(params: Record<string, unknown>): NostrEvent {
	return {
		...params,
		id: 'new-id',
		pubkey: PUBKEY,
		sig: 'new-sig'
	} as NostrEvent;
}

function setupWindow(
	options: { encrypt?: (pubkey: string, plaintext: string) => Promise<string> } = {}
) {
	const signEvent = vi.fn((params: Record<string, unknown>) => Promise.resolve(makeSigned(params)));
	const encrypt = vi.fn(options.encrypt ?? (() => Promise.resolve('new-cipher')));
	vi.stubGlobal('window', {
		nostr: {
			signEvent,
			nip44: { encrypt, decrypt: vi.fn() }
		}
	});
	return { signEvent, encrypt };
}

function setupRx(relayUrls: string[] = ['wss://relay-a.example', 'wss://relay-b.example']) {
	const observers: TestObserver[] = [];
	const send = vi.fn((_params: unknown, _options?: SendOptions) => ({
		subscribe(observer: TestObserver) {
			observers.push(observer);
			return { unsubscribe: vi.fn() };
		}
	}));
	const getDefaultRelays = vi.fn((options?: { filter?: string }) => {
		if (options?.filter === 'write-all') {
			return Object.fromEntries(relayUrls.map((url) => [url, { url, read: false, write: true }]));
		}
		return {};
	});
	mockState.rx = { send, getDefaultRelays };
	return { send, getDefaultRelays, observers };
}

// publishDraft は署名・暗号化を await するので、send が呼ばれるまで待つ。
// vi.waitFor は既定の待ち間隔がタイムアウト(数十ms)より長くなり得るため使わない
async function waitForObserver(observers: TestObserver[]): Promise<TestObserver> {
	for (let i = 0; i < 100; i++) {
		if (observers.length > 0) return observers[0];
		await new Promise((resolve) => setTimeout(resolve, 0));
	}
	throw new Error('send が呼ばれませんでした');
}

describe('publishDraft', () => {
	beforeEach(() => {
		auth.pubkey = PUBKEY;
	});

	afterEach(() => {
		auth.pubkey = undefined;
		vi.unstubAllGlobals();
	});

	it('存在確認後に書き込み先が変わった場合は署名しない', async () => {
		const { signEvent } = setupWindow();
		const { send } = setupRx(['wss://changed.example']);
		await expect(
			publishDraft(new ListDraft(makeSource()), {
				checkedWriteRelays: ['wss://relay-a.example']
			})
		).rejects.toThrow('リレー設定が変更されました');
		expect(signEvent).not.toHaveBeenCalled();
		expect(send).not.toHaveBeenCalled();
	});

	it('公開側だけの編集では元のcontentを再利用し、1件以上OKなら成功する', async () => {
		const { signEvent, encrypt } = setupWindow();
		const { send, observers } = setupRx();
		const draft = new ListDraft(makeSource({ content: 'old-cipher' }));
		draft.updateMetadata({ title: '新しい題', description: '', image: '' });
		const progress: RelayPublishResult[][] = [];

		const promise = publishDraft(draft, {
			timeoutMs: 1000,
			onProgress: (relays) => progress.push(relays)
		});
		const observer = await waitForObserver(observers);
		observer.next({ from: 'wss://relay-a.example', ok: true, done: true });
		observer.next({
			from: 'wss://relay-b.example',
			ok: false,
			notice: 'blocked: no write',
			done: true
		});
		observer.complete();

		const result = await promise;
		expect(result.event.id).toBe('new-id');
		expect(result.event.content).toBe('old-cipher');
		expect(result.event.tags).toContainEqual(['title', '新しい題']);
		expect(encrypt).not.toHaveBeenCalled();
		expect(signEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				kind: 30000,
				content: 'old-cipher'
			})
		);
		expect(typeof signEvent.mock.calls[0][0].created_at).toBe('number');
		expect(result.relays).toEqual([
			{ url: 'wss://relay-a.example', status: 'ok', notice: undefined },
			{ url: 'wss://relay-b.example', status: 'rejected', notice: 'blocked: no write' }
		]);
		// 最初の進捗は全リレー待機中
		expect(progress[0]).toEqual([
			{ url: 'wss://relay-a.example', status: 'pending' },
			{ url: 'wss://relay-b.example', status: 'pending' }
		]);
		// 固定signerは再署名せず、署名済みイベントをそのまま返す
		const options = send.mock.calls[0][1]!;
		expect(options.completeOn).toBe('all-ok');
		// 結果一覧と同じwriteリレーだけへ送る
		expect(options.on).toEqual({
			relays: ['wss://relay-a.example', 'wss://relay-b.example']
		});
		expect(options.signer).toBeDefined();
		await expect(options.signer!.signEvent({})).resolves.toBe(result.event);
		await expect(options.signer!.getPublicKey()).resolves.toBe(PUBKEY);
	});

	it('非公開タグを変更した場合はNIP-44で暗号化し直したcontentを使う', async () => {
		const { signEvent, encrypt } = setupWindow({ encrypt: () => Promise.resolve('new-cipher') });
		const { observers } = setupRx(['wss://relay-a.example']);
		const draft = new ListDraft(makeSource({ content: 'old-cipher' }));
		draft.setPrivateTags([['word', 'secret']]);
		expect(draft.privateChanged).toBe(false);
		const secretUid = draft.privateTags![0].uid;
		draft.updateTag(secretUid, ['word', 'secret-changed']);
		expect(draft.privateChanged).toBe(true);

		const promise = publishDraft(draft, { timeoutMs: 1000 });
		const observer = await waitForObserver(observers);
		observer.next({ from: 'wss://relay-a.example', ok: true, done: true });
		observer.complete();

		const result = await promise;
		expect(encrypt).toHaveBeenCalledWith(PUBKEY, JSON.stringify([['word', 'secret-changed']]));
		expect(signEvent).toHaveBeenCalledWith(expect.objectContaining({ content: 'new-cipher' }));
		expect(result.event.content).toBe('new-cipher');
	});

	it('暗号化待ち中にタグが移動されても、書き込み時点のスナップショットでイベントを作る', async () => {
		let resolveEncrypt!: (value: string) => void;
		const { signEvent, encrypt } = setupWindow({
			encrypt: () =>
				new Promise<string>((resolve) => {
					resolveEncrypt = resolve;
				})
		});
		const { observers } = setupRx(['wss://relay-a.example']);
		const draft = new ListDraft(
			makeSource({
				content: 'old-cipher',
				tags: [
					['d', 'mylist'],
					['word', 'alpha']
				]
			})
		);
		draft.setPrivateTags([['word', 'secret']]);
		draft.updateTag(draft.privateTags![0].uid, ['word', 'secret-changed']);

		const promise = publishDraft(draft, { timeoutMs: 1000 });
		// 暗号化の完了を待っている間に公開タグを非公開へ移す
		draft.moveToSide(draft.publicTags[0].uid, 'private');
		resolveEncrypt('new-cipher');
		const observer = await waitForObserver(observers);
		observer.next({ from: 'wss://relay-a.example', ok: true, done: true });
		observer.complete();

		const result = await promise;
		// 公開タグ・非公開タグともクリック時点の内容で一貫している
		expect(encrypt).toHaveBeenCalledWith(PUBKEY, JSON.stringify([['word', 'secret-changed']]));
		expect(result.event.content).toBe('new-cipher');
		expect(result.event.tags).toContainEqual(['word', 'alpha']);
		expect(signEvent).toHaveBeenCalledTimes(1);
		expect(signEvent.mock.calls[0][0].tags).toContainEqual(['word', 'alpha']);
	});

	it('元イベントのcreated_atが未来でも、それを確実に上回る時刻で署名する', async () => {
		const { signEvent } = setupWindow();
		const { observers } = setupRx(['wss://relay-a.example']);
		const future = Math.floor(Date.now() / 1000) + 3600;
		const draft = new ListDraft(makeSource({ created_at: future }));
		draft.updateMetadata({ title: '題', description: '', image: '' });

		const promise = publishDraft(draft, { timeoutMs: 1000 });
		const observer = await waitForObserver(observers);
		observer.next({ from: 'wss://relay-a.example', ok: true, done: true });
		observer.complete();

		const result = await promise;
		expect(result.event.created_at).toBe(future + 1);
		expect(signEvent).toHaveBeenCalledWith(expect.objectContaining({ created_at: future + 1 }));
	});

	it('ログインしていない場合は書き込まない', async () => {
		auth.pubkey = undefined;
		setupWindow();
		const { send } = setupRx();
		const draft = new ListDraft(makeSource());

		await expect(publishDraft(draft)).rejects.toThrow('ログイン');
		expect(send).not.toHaveBeenCalled();
	});

	it('リスト作者以外は書き込まない', async () => {
		auth.pubkey = OTHER;
		setupWindow();
		const { send } = setupRx();
		const draft = new ListDraft(makeSource());

		await expect(publishDraft(draft)).rejects.toThrow('作者ではない');
		expect(send).not.toHaveBeenCalled();
	});

	it('window.nostrがない場合は拒否する', async () => {
		vi.stubGlobal('window', {});
		setupRx();
		const draft = new ListDraft(makeSource());

		await expect(publishDraft(draft)).rejects.toThrow('window.nostr');
	});

	it('書き込み先リレーがない場合は拒否する', async () => {
		setupWindow();
		const { send } = setupRx([]);
		const draft = new ListDraft(makeSource());

		await expect(publishDraft(draft)).rejects.toThrow('書き込み先のリレー');
		expect(send).not.toHaveBeenCalled();
	});

	it('署名結果のpubkeyが作者と違う場合は拒否する', async () => {
		vi.stubGlobal('window', {
			nostr: {
				signEvent: vi.fn((params: Record<string, unknown>) =>
					Promise.resolve({
						...params,
						id: 'new-id',
						pubkey: OTHER,
						sig: 'sig'
					})
				),
				nip44: { encrypt: vi.fn(), decrypt: vi.fn() }
			}
		});
		const { send } = setupRx();
		const draft = new ListDraft(makeSource());

		await expect(publishDraft(draft)).rejects.toThrow('署名結果が正しくありません');
		expect(send).not.toHaveBeenCalled();
	});

	it('全リレーに拒否された場合はリレー別結果付きのエラーになる', async () => {
		setupWindow();
		const { observers } = setupRx();
		const draft = new ListDraft(makeSource());

		const promise = publishDraft(draft, { timeoutMs: 1000 });
		const observer = await waitForObserver(observers);
		observer.next({
			from: 'wss://relay-a.example',
			ok: false,
			notice: 'blocked: spam',
			done: true
		});
		observer.next({
			from: 'wss://relay-b.example',
			ok: false,
			notice: 'rate limited',
			done: true
		});
		observer.complete();

		await expect(promise).rejects.toSatisfy((error: unknown) => {
			expect(error).toBeInstanceOf(PublishFailedError);
			const failed = error as PublishFailedError;
			expect(failed.message).toContain('拒否');
			expect(failed.relays).toEqual([
				{ url: 'wss://relay-a.example', status: 'rejected', notice: 'blocked: spam' },
				{ url: 'wss://relay-b.example', status: 'rejected', notice: 'rate limited' }
			]);
			return true;
		});
	});

	it('応答がないリレーはタイムアウトさせ、OKが1件もなければ失敗にする', async () => {
		setupWindow();
		const { observers } = setupRx();
		const draft = new ListDraft(makeSource());
		const progress: RelayPublishResult[][] = [];

		const promise = publishDraft(draft, {
			timeoutMs: 30,
			onProgress: (relays) => progress.push(relays)
		});
		await waitForObserver(observers);

		await expect(promise).rejects.toSatisfy((error: unknown) => {
			expect(error).toBeInstanceOf(PublishFailedError);
			const failed = error as PublishFailedError;
			expect(failed.message).toContain('応答');
			expect(failed.relays).toEqual([
				{ url: 'wss://relay-a.example', status: 'timeout' },
				{ url: 'wss://relay-b.example', status: 'timeout' }
			]);
			return true;
		});
		// 最後の進捗もタイムアウト確定後の内容になる
		expect(progress[progress.length - 1]).toEqual([
			{ url: 'wss://relay-a.example', status: 'timeout' },
			{ url: 'wss://relay-b.example', status: 'timeout' }
		]);
	});

	it('一部OK・一部応答なしでもOKが1件あれば成功とし、未応答はタイムアウトにする', async () => {
		setupWindow();
		const { observers } = setupRx();
		const draft = new ListDraft(makeSource());

		const promise = publishDraft(draft, { timeoutMs: 30 });
		const observer = await waitForObserver(observers);
		observer.next({ from: 'wss://relay-a.example', ok: true, done: true });

		const result = await promise;
		expect(result.relays).toEqual([
			{ url: 'wss://relay-a.example', status: 'ok', notice: undefined },
			{ url: 'wss://relay-b.example', status: 'timeout' }
		]);
	});

	it('タイムアウトは署名完了後から数え、署名待ちの時間を含めない', async () => {
		// 署名に120msかかっても、タイムアウト50msは署名完了後に開始される
		vi.stubGlobal('window', {
			nostr: {
				signEvent: vi.fn(async (params: Record<string, unknown>) => {
					await new Promise((resolve) => setTimeout(resolve, 120));
					return makeSigned(params);
				}),
				nip44: { encrypt: vi.fn(), decrypt: vi.fn() }
			}
		});
		const { observers } = setupRx(['wss://relay-a.example']);
		const draft = new ListDraft(makeSource());

		const promise = publishDraft(draft, { timeoutMs: 50 });
		const observer = await waitForObserver(observers);
		observer.next({ from: 'wss://relay-a.example', ok: true, done: true });
		observer.complete();

		const result = await promise;
		expect(result.relays).toEqual([
			{ url: 'wss://relay-a.example', status: 'ok', notice: undefined }
		]);
	});

	it('auth-requiredの途中応答では確定せず、後続のOKで成功する', async () => {
		setupWindow();
		const { observers } = setupRx(['wss://relay-a.example']);
		const draft = new ListDraft(makeSource());

		const promise = publishDraft(draft, { timeoutMs: 1000 });
		const observer = await waitForObserver(observers);
		observer.next({
			from: 'wss://relay-a.example',
			ok: false,
			notice: 'auth-required: please authenticate',
			done: false
		});
		observer.next({ from: 'wss://relay-a.example', ok: true, done: true });
		observer.complete();

		const result = await promise;
		expect(result.relays).toEqual([
			{ url: 'wss://relay-a.example', status: 'ok', notice: undefined }
		]);
	});
});
