// src/lib/list/cardActions.ts
// カード・作者・イベントに対する操作。メニューから呼ばれる。
// クリップボードや別ウィンドウなどブラウザAPIに触るが、通知やUI状態は呼び出し側に任せる。
import { parseReplaceableAddress } from 'applesauce-core/helpers';
import { nip19 } from 'nostr-tools';
import { getOpenInUrlTemplate } from '#lib/openInSettings.ts';

// タグを外部ビューアで開くためのURL。対応していないタグや値が壊れている場合は null
export function getOpenInUrl(
	tag: string[],
	template: string = getOpenInUrlTemplate()
): string | null {
	const type = tag[0];
	const value = tag[1];
	if (!value) return null;
	let entity: string;
	try {
		if (type === 'p') {
			entity = nip19.npubEncode(value);
		} else if (type === 'e') {
			const relays = tag[2] ? [tag[2]] : undefined;
			entity = nip19.neventEncode({ id: value, relays });
		} else if (type === 'a') {
			const pointer = parseReplaceableAddress(value);
			if (!pointer) return null;
			const relays = tag[2] ? [tag[2]] : undefined;
			entity = nip19.naddrEncode({ ...pointer, relays });
		} else {
			return null;
		}
	} catch {
		// pubkeyやidの形式が不正な場合は開けない
		return null;
	}
	return template.replaceAll('{entity}', entity);
}

// タグを外部ビューアで開く
export function openInClient(tag: string[]): void {
	const url = getOpenInUrl(tag);
	if (!url) return;
	window.open(url, '_blank', 'noopener,noreferrer');
}

function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

// タグの生JSONを別ウィンドウで表示する
export function showRawJson(tag: string[]): void {
	const json = JSON.stringify(tag, null, 2);
	const html = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>Raw JSON</title></head><body><pre>${escapeHtml(json)}</pre></body></html>`;
	const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
	window.open(url, '_blank', 'noopener,noreferrer');
	// 開いたウィンドウが読み込む猶予を置いてから解放する
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// pubkeyをnpub形式にしてコピーする
export async function copyNpub(pubkey: string): Promise<void> {
	await navigator.clipboard.writeText(nip19.npubEncode(pubkey));
}

// イベントIDをnevent形式にしてコピーする
export async function copyNevent(id: string, relays?: string[]): Promise<void> {
	await navigator.clipboard.writeText(nip19.neventEncode({ id, relays }));
}

// アドレス可能イベントのkind・pubkey・identifierをnaddr形式にしてコピーする
export async function copyNaddr(kind: number, pubkey: string, identifier: string): Promise<void> {
	await navigator.clipboard.writeText(nip19.naddrEncode({ kind, pubkey, identifier }));
}

// リストのURLを共有する。Web Share APIが使えなければURLをコピーする。
// 表示中のページURLではなく、共有したいリストのURLを呼び出し側から渡す
export async function shareList(
	url: string = globalThis.location.href
): Promise<'shared' | 'copied'> {
	if (typeof navigator.share === 'function') {
		await navigator.share({ title: document.title, url });
		return 'shared';
	}
	await navigator.clipboard.writeText(url);
	return 'copied';
}
