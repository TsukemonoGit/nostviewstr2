import { createRxBackwardReq } from 'rx-nostr';
import { getReplaceableIdentifier } from 'applesauce-core/helpers';
import { getRxNostr } from '#lib/nostr/rx-nostr.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';

export async function checkNewList(
	kind: number,
	pubkey: string,
	identifier: string
): Promise<{ exists: boolean; writeRelays: string[] }> {
	const rx = getRxNostr();
	const writeRelays = Object.keys(rx.getDefaultRelays({ filter: 'write-all' }));
	if (writeRelays.length === 0) throw new Error('書き込み先のリレーが設定されていません');

	const relays = [
		...new Set([...writeRelays, ...Object.keys(rx.getDefaultRelays({ filter: 'read-all' }))])
	];
	const req = createRxBackwardReq();
	const finished = new Set<string>();
	const subIds = new Set<string>();

	return new Promise((resolve, reject) => {
		const outgoing = rx.createOutgoingMessageObservable().subscribe(({ message }) => {
			if (message[0] === 'REQ' && message[1].startsWith(`${req.rxReqId}:`)) {
				subIds.add(message[1]);
			}
		});
		const messages = rx.createAllMessageObservable().subscribe((packet) => {
			if (packet.type === 'EOSE' && subIds.has(packet.subId)) finished.add(packet.from);
		});
		let exists = false;
		const events = rx.use(req, { on: { relays } }).subscribe({
			next: (packet) => {
				eventStore.add(packet.event, packet.from);
				if (
					packet.event.kind === kind &&
					packet.event.pubkey === pubkey &&
					(kind < 30000 || kind >= 40000 || getReplaceableIdentifier(packet.event) === identifier)
				) {
					exists = true;
				}
			},
			error: (error: unknown) => {
				outgoing.unsubscribe();
				messages.unsubscribe();
				reject(error instanceof Error ? error : new Error(String(error)));
			},
			complete: () => {
				// EOSEの処理順によっては、完了通知が生メッセージより先に届く。
				queueMicrotask(() => {
					outgoing.unsubscribe();
					messages.unsubscribe();
					if (exists) {
						resolve({ exists: true, writeRelays });
					} else if (relays.every((relay) => finished.has(relay))) {
						resolve({ exists: false, writeRelays });
					} else {
						reject(new Error('既存リストを確認できませんでした。リレーの接続を確認してください'));
					}
				});
			}
		});
		try {
			req.emit({
				kinds: [kind],
				authors: [pubkey],
				...(kind >= 30000 && kind < 40000 ? { '#d': [identifier] } : {})
			});
			req.over();
		} catch (error) {
			events.unsubscribe();
			outgoing.unsubscribe();
			messages.unsubscribe();
			reject(error instanceof Error ? error : new Error(String(error)));
		}
	});
}
