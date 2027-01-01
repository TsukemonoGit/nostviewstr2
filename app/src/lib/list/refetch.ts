// src/lib/list/refetch.ts
// p/e/aタグが指すイベントをリレーから取り直す。届いたイベントはeventStore経由でカードに反映される
import { parseReplaceableAddress, type Filter } from 'applesauce-core/helpers';
import { fetchBackward } from '#lib/nostr/rx-nostr.ts';

function toFilter(tag: string[]): Filter | null {
	const [type, value] = tag;
	if (!value) return null;
	if (type === 'p') return { kinds: [0], authors: [value] };
	if (type === 'e') return { ids: [value] };
	if (type !== 'a') return null;

	const pointer = parseReplaceableAddress(value);
	if (!pointer) return null;
	return {
		kinds: [pointer.kind],
		authors: [pointer.pubkey],
		// kind 30000番台はdタグで特定する（空文字も有効な値）
		...(pointer.kind >= 30000 && pointer.kind < 40000 ? { '#d': [pointer.identifier] } : {})
	};
}

export function canRefetch(tag: string[]): boolean {
	return toFilter(tag) !== null;
}

export function refetchEvent(tag: string[]): void {
	const filter = toFilter(tag);
	if (!filter) return;

	// デフォルトリレー宛て
	fetchBackward(filter);
	// リレーヒントがあれば、そちらにも問い合わせる
	if (tag[2]) fetchBackward(filter, [tag[2]]);
}
