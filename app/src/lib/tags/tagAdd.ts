// src/lib/tags/tagAdd.ts
// タグ追加フォームの入力検証とタグ配列への変換。
// 画面の詳細（レイアウト）を知らない純粋関数として切り出し、単体テストしやすくする。
import { nip19 } from 'nostr-tools';
import { normalizeURL } from 'nostr-tools/utils';
import { TAG_FIELD_LABELS } from './tagFields.ts';

// 追加フォームで選べるタグ種別（TAG_FIELD_LABELSにあるものをすべて並べる）
export const TAG_ADD_TYPES = [
	'p',
	'e',
	'a',
	't',
	'word',
	'relay',
	'r',
	'group',
	'emoji',
	'server'
] as const;
export type TagAddType = (typeof TAG_ADD_TYPES)[number];

export type TagAddField = {
	placeholder?: string;
	optional?: boolean;
	// 入力値をこの候補から選ばせる場合に指定する
	choices?: string[];
};

// 各項目の見出しは TAG_FIELD_LABELS を共用し、ここでは入力補助だけを持つ
export const TAG_ADD_FIELDS: Record<TagAddType, TagAddField[]> = {
	p: [
		{ placeholder: 'npub / nprofile / hex' },
		{ placeholder: 'wss://...', optional: true },
		{ placeholder: 'petname', optional: true }
	],
	e: [{ placeholder: 'note / nevent / hex' }, { placeholder: 'wss://...', optional: true }],
	a: [
		{ placeholder: 'naddr / kind:pubkey:identifier' },
		{ placeholder: 'wss://...', optional: true }
	],
	t: [{ placeholder: '#hashtag' }],
	word: [{ placeholder: 'word' }],
	relay: [{ placeholder: 'wss://...' }],
	r: [
		{ placeholder: 'wss://... / https://...' },
		{ placeholder: 'read / write', optional: true, choices: ['', 'read', 'write'] }
	],
	group: [
		{ placeholder: 'group id' },
		{ placeholder: 'wss://...' },
		{ placeholder: 'name', optional: true }
	],
	emoji: [{ placeholder: 'shortcode' }, { placeholder: 'https://...png' }],
	server: [{ placeholder: 'https://...' }]
};

export type TagAddError =
	| 'required'
	| 'invalidPubkey'
	| 'invalidEventId'
	| 'invalidAddress'
	| 'invalidRelayUrl'
	| 'invalidReadWrite'
	| 'invalidEmojiName'
	| 'invalidEmojiUrl'
	| 'invalidServerUrl';

export type TagAddResult = { tag: string[] } | { error: TagAddError };

const HEX64 = /^[0-9a-f]{64}$/i;

function stripNostr(input: string): string {
	return input.trim().replace(/^nostr:/i, '');
}

// npub / nprofile / 16進pubkeyを受け取り、16進pubkeyへ揃える
export function normalizePubkey(input: string): string | null {
	const value = stripNostr(input);
	if (HEX64.test(value)) return value.toLowerCase();
	try {
		const decoded = nip19.decode(value);
		if (decoded.type === 'npub') return decoded.data;
		if (decoded.type === 'nprofile') return decoded.data.pubkey;
	} catch {
		// デコード失敗はnullを返す
	}
	return null;
}

// note / nevent / 16進イベントIDを受け取り、16進IDへ揃える
export function normalizeEventId(input: string): string | null {
	const value = stripNostr(input);
	if (HEX64.test(value)) return value.toLowerCase();
	try {
		const decoded = nip19.decode(value);
		if (decoded.type === 'note') return decoded.data;
		if (decoded.type === 'nevent') return decoded.data.id;
	} catch {
		// デコード失敗はnullを返す
	}
	return null;
}

// naddr または kind:pubkey:identifier を受け取り、kind:pubkey:identifier へ揃える
export function normalizeAddress(input: string): string | null {
	const value = stripNostr(input);
	try {
		const decoded = nip19.decode(value);
		if (decoded.type === 'naddr') {
			const { kind, pubkey, identifier } = decoded.data;
			return `${kind}:${pubkey}:${identifier}`;
		}
	} catch {
		// naddrでなければkind:pubkey:identifierとして解釈する
	}
	const first = value.indexOf(':');
	const second = first === -1 ? -1 : value.indexOf(':', first + 1);
	if (first <= 0 || second === -1) return null;
	const kindText = value.slice(0, first);
	const pubkeyText = value.slice(first + 1, second);
	const identifier = value.slice(second + 1);
	if (!/^\d+$/.test(kindText)) return null;
	if (!identifier) return null;
	const pubkey = normalizePubkey(pubkeyText);
	if (!pubkey) return null;
	return `${Number(kindText)}:${pubkey}:${identifier}`;
}

// ws:// または wss:// のリレーURLだけを通し、末尾スラッシュ等を揃える
export function normalizeRelayUrl(input: string): string | null {
	const value = input.trim();
	if (!/^wss?:\/\//i.test(value)) return null;
	try {
		// normalizeURLはhttps://もwss://へ変換するため、元の入力がws/wssか先に確認する
		return normalizeURL(value);
	} catch {
		return null;
	}
}

function isHttpUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

function trimOptional(values: string[]): string[] {
	const next = values.map((value) => value.trim());
	while (next.length > 0 && next[next.length - 1] === '') next.pop();
	return next;
}

// 種類ごとの入力値をタグ配列に変換する。不正ならエラー種別を返す
export function parseTagInput(type: TagAddType, rawValues: string[]): TagAddResult {
	const values = trimOptional(rawValues);
	switch (type) {
		case 'p': {
			if (!values[0]) return { error: 'required' };
			const pubkey = normalizePubkey(values[0]);
			if (!pubkey) return { error: 'invalidPubkey' };
			const relay = values[1] ?? '';
			const petname = values[2] ?? '';
			const tag = ['p', pubkey];
			// 途中の空欄を詰めず、petnameがあればrelay位置を空文字で埋める
			if (relay || petname) tag.push(relay);
			if (petname) tag.push(petname);
			return { tag };
		}
		case 'e': {
			if (!values[0]) return { error: 'required' };
			const id = normalizeEventId(values[0]);
			if (!id) return { error: 'invalidEventId' };
			const relay = values[1] ?? '';
			return { tag: relay ? ['e', id, relay] : ['e', id] };
		}
		case 'a': {
			if (!values[0]) return { error: 'required' };
			const address = normalizeAddress(values[0]);
			if (!address) return { error: 'invalidAddress' };
			const relay = values[1] ?? '';
			return { tag: relay ? ['a', address, relay] : ['a', address] };
		}
		case 't': {
			const hashtag = (values[0] ?? '').replace(/^#/, '');
			if (!hashtag) return { error: 'required' };
			return { tag: ['t', hashtag] };
		}
		case 'word': {
			if (!values[0]) return { error: 'required' };
			return { tag: ['word', values[0]] };
		}
		case 'relay': {
			if (!values[0]) return { error: 'required' };
			const url = normalizeRelayUrl(values[0]);
			if (!url) return { error: 'invalidRelayUrl' };
			return { tag: ['relay', url] };
		}
		case 'r': {
			if (!values[0]) return { error: 'required' };
			const readWrite = (values[1] ?? '').toLowerCase();
			if (readWrite && readWrite !== 'read' && readWrite !== 'write') {
				return { error: 'invalidReadWrite' };
			}
			return { tag: readWrite ? ['r', values[0], readWrite] : ['r', values[0]] };
		}
		case 'group': {
			if (!values[0] || !values[1]) return { error: 'required' };
			const relay = normalizeRelayUrl(values[1]);
			if (!relay) return { error: 'invalidRelayUrl' };
			const name = values[2] ?? '';
			return { tag: name ? ['group', values[0], relay, name] : ['group', values[0], relay] };
		}
		case 'emoji': {
			if (!values[0] || !values[1]) return { error: 'required' };
			if (!/^[a-zA-Z0-9_-]+$/.test(values[0])) return { error: 'invalidEmojiName' };
			if (!isHttpUrl(values[1])) return { error: 'invalidEmojiUrl' };
			return { tag: ['emoji', values[0], values[1]] };
		}
		case 'server': {
			if (!values[0]) return { error: 'required' };
			if (!isHttpUrl(values[0])) return { error: 'invalidServerUrl' };
			return { tag: ['server', values[0]] };
		}
	}
}

// 参照元と同じく、先頭2要素が同じタグを重複とみなす
export function isDuplicateTag(tags: string[][], tag: string[]): boolean {
	return tags.some((existing) => existing[0] === tag[0] && existing[1] === tag[1]);
}

// 画面で項目名を引くためのヘルパー（存在しない場合は要素番号へフォールバック）
export function tagAddFieldLabel(type: TagAddType, index: number): string | undefined {
	return TAG_FIELD_LABELS[type]?.[index];
}
