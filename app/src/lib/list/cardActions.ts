// src/lib/list/cardActions.ts
// カード・作者・イベントに対する操作。メニューから呼ばれる。
// クリップボードや別ウィンドウなどブラウザAPIに触るが、通知やUI状態は呼び出し側に任せる。
import { parseReplaceableAddress } from 'applesauce-core/helpers';
import { nip19 } from 'nostr-tools';

// タグで「値」としてコピーする文字列。先頭はタグ種別なので2番目を優先する
export function getTagCopyValue(tag: string[]): string {
	return tag[1] ?? tag[0] ?? '';
}

// タグを njump で開くためのURL。対応していないタグや値が壊れている場合は null
export function getOpenInUrl(tag: string[]): string | null {
	const type = tag[0];
	const value = tag[1];
	if (!value) return null;
	try {
		if (type === 'p') {
			return `https://njump.me/${nip19.npubEncode(value)}`;
		}
		if (type === 'e') {
			const relays = tag[2] ? [tag[2]] : undefined;
			return `https://njump.me/${nip19.neventEncode({ id: value, relays })}`;
		}
		if (type === 'a') {
			const pointer = parseReplaceableAddress(value);
			if (!pointer) return null;
			const relays = tag[2] ? [tag[2]] : undefined;
			return `https://njump.me/${nip19.naddrEncode({ ...pointer, relays })}`;
		}
	} catch {
		// pubkeyやidの形式が不正な場合は開けない
		return null;
	}
	return null;
}

// タグの主値をクリップボードへコピーする
export async function copyTagValue(tag: string[]): Promise<void> {
	await navigator.clipboard.writeText(getTagCopyValue(tag));
}

// タグを外部ビューア（njump）で開く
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

// アドレス可能イベントのkind・pubkey・identifierをnaddr形式にしてコピーする
export async function copyNaddr(kind: number, pubkey: string, identifier: string): Promise<void> {
	await navigator.clipboard.writeText(nip19.naddrEncode({ kind, pubkey, identifier }));
}

// 表示中のリストのURLを共有する。Web Share APIが使えなければURLをコピーする
export async function shareList(): Promise<void> {
	const url = globalThis.location.href;
	if (typeof navigator.share === 'function') {
		await navigator.share({ title: document.title, url });
		return;
	}
	await navigator.clipboard.writeText(url);
}
