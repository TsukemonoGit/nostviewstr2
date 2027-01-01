import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Event as NostrEvent } from 'nostr-tools';
import type { RxReq } from 'rx-nostr';
import { eventStore } from '#lib/nostr/eventStore.ts';
import { checkNewList } from './checkNewList.ts';

const getRx = vi.hoisted(() => vi.fn());
vi.mock('#lib/nostr/rx-nostr.ts', () => ({ getRxNostr: getRx }));

const PUBKEY = 'a'.repeat(64);
const RELAY_A = 'wss://a.example';
const RELAY_B = 'wss://b.example';

function setup() {
	let onOutgoing: (packet: { message: ['REQ', string] }) => void = () => {};
	let onMessage: (packet: { type: 'EOSE'; subId: string; from: string }) => void = () => {};
	let observer:
		| {
				next: (packet: { event: NostrEvent; from: string }) => void;
				complete: () => void;
		  }
		| undefined;
	let subId = '';
	let filters: unknown;
	const outgoingUnsubscribe = vi.fn();
	const messageUnsubscribe = vi.fn();
	const rx = {
		getDefaultRelays: ({ filter }: { filter: string }) =>
			Object.fromEntries(
				(filter === 'write-all' ? [RELAY_A] : [RELAY_B]).map((url) => [url, { url }])
			),
		createOutgoingMessageObservable: () => ({
			subscribe: (callback: typeof onOutgoing) => {
				onOutgoing = callback;
				return { unsubscribe: outgoingUnsubscribe };
			}
		}),
		createAllMessageObservable: () => ({
			subscribe: (callback: typeof onMessage) => {
				onMessage = callback;
				return { unsubscribe: messageUnsubscribe };
			}
		}),
		use: (req: RxReq) => ({
			subscribe: (value: NonNullable<typeof observer>) => {
				observer = value;
				const sub = req.getReqPacketObservable().subscribe((packet) => {
					filters = packet.filters;
					subId = `${req.rxReqId}:0`;
					onOutgoing({ message: ['REQ', subId] });
				});
				return sub;
			}
		})
	};
	getRx.mockReturnValue(rx);
	return {
		eose: (from: string) => onMessage({ type: 'EOSE', subId, from }),
		finish: () => {
			if (!observer) throw new Error('No subscription');
			observer.complete();
		},
		event: (event: NostrEvent) => {
			if (!observer) throw new Error('No subscription');
			observer.next({ event, from: RELAY_A });
		},
		filters: () => filters,
		outgoingUnsubscribe,
		messageUnsubscribe
	};
}

afterEach(() => {
	getRx.mockReset();
	vi.restoreAllMocks();
});

describe('checkNewList', () => {
	it('全リレーのEOSEを受けて初めて存在しないと判定する', async () => {
		const relay = setup();
		const result = checkNewList(30000, PUBKEY, 'mylist');
		expect(relay.filters()).toEqual([{ kinds: [30000], authors: [PUBKEY], '#d': ['mylist'] }]);
		relay.eose(RELAY_A);
		relay.finish();
		relay.eose(RELAY_B);
		await expect(result).resolves.toEqual({ exists: false, writeRelays: [RELAY_A] });
		expect(relay.outgoingUnsubscribe).toHaveBeenCalledOnce();
		expect(relay.messageUnsubscribe).toHaveBeenCalledOnce();
	});

	it('確認中に既存イベントが届けば存在すると判定する', async () => {
		const relay = setup();
		vi.spyOn(eventStore, 'add').mockImplementation((event) => event);
		const result = checkNewList(10003, PUBKEY, '');
		expect(relay.filters()).toEqual([{ kinds: [10003], authors: [PUBKEY] }]);
		relay.event({
			id: 'existing',
			sig: '',
			kind: 10003,
			pubkey: PUBKEY,
			created_at: 1,
			content: '',
			tags: []
		});
		relay.finish();
		await expect(result).resolves.toEqual({ exists: true, writeRelays: [RELAY_A] });
	});

	it('一部のリレーが応答しない場合は存在しないと判定しない', async () => {
		const relay = setup();
		const result = checkNewList(30000, PUBKEY, 'mylist');
		relay.eose(RELAY_A);
		relay.finish();
		await expect(result).rejects.toThrow('既存リストを確認できませんでした');
	});

	it('異なるidentifierのイベントは重複と判定しない', async () => {
		const relay = setup();
		vi.spyOn(eventStore, 'add').mockImplementation((event) => event);
		const result = checkNewList(30000, PUBKEY, 'mylist');
		relay.event({
			id: 'other',
			sig: '',
			kind: 30000,
			pubkey: PUBKEY,
			created_at: 1,
			content: '',
			tags: [['d', 'other']]
		});
		relay.eose(RELAY_A);
		relay.eose(RELAY_B);
		relay.finish();
		await expect(result).resolves.toEqual({ exists: false, writeRelays: [RELAY_A] });
	});

	it('書き込み先がない場合は確認せず失敗する', async () => {
		getRx.mockReturnValue({ getDefaultRelays: () => ({}) });
		await expect(checkNewList(30000, PUBKEY, 'mylist')).rejects.toThrow(
			'書き込み先のリレーが設定されていません'
		);
	});
});
