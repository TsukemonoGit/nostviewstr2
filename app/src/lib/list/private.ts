// src/lib/list/private.ts
// プライベートタグの復号・暗号化（NIP-51）。
//
// NIP-51のプライベートタグは、リスト作者自身の鍵で共有鍵を作って
// contentに暗号化して入れる。秘密鍵はアプリに持たず、NIP-07の
// window.nostr（nostr-login経由）に暗号化・復号を任せる。
//
// - 復号: contentを復号してJSON配列（タグ配列と同じ形）を得る。
//   現行のNIP-44を基本とし、旧方式NIP-04の暗号文（"?iv="を含む）は
//   NIP-04として復号する。
// - 暗号化: プライベートタグのJSON配列を文字列化し、NIP-44で暗号化する。
//   新規にNIP-04で書き出すことはしない。
//
// 復号が要るのはプライベートタブを開くときと、
// プライベートへ移すときだけ。公開側だけの編集では
// 元のcontentをそのまま付け直すので復号しない。
import type { WindowNostr } from 'nostr-tools/nip07';
import { auth } from '#lib/nostr/auth.svelte.ts';

declare global {
	interface Window {
		nostr?: WindowNostr;
	}
}

// 自分自身を相手先にした暗号化のため、ログイン中のpubkeyが必要
function requirePubkey(): string {
	if (!auth.pubkey) {
		throw new Error('ログインしていないため、プライベートタグを処理できません');
	}
	return auth.pubkey;
}

function requireNostr(): WindowNostr {
	const nostr = typeof window === 'undefined' ? undefined : window.nostr;
	if (!nostr) {
		throw new Error('署名機能（window.nostr）が利用できません');
	}
	return nostr;
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

function isTagArray(value: unknown): value is string[][] {
	return Array.isArray(value) && value.every((tag: unknown) => isStringArray(tag));
}

function parsePrivateTags(plain: string): string[][] {
	let parsed: unknown;
	try {
		parsed = JSON.parse(plain);
	} catch {
		throw new Error('プライベートタグの復号結果が JSON として読み取れません');
	}
	if (!isTagArray(parsed)) {
		throw new Error('プライベートタグの形式が正しくありません');
	}
	return parsed;
}

export async function decryptPrivateTags(content: string): Promise<string[][]> {
	// contentが空ならプライベートタグは空。ログインも復号も要らない
	if (!content) return [];

	const pubkey = requirePubkey();
	const nostr = requireNostr();

	// NIP-04の暗号文は "<ciphertext>?iv=<iv>" の形になる
	const plain = content.includes('?iv=')
		? await decryptNip04(nostr, pubkey, content)
		: await decryptNip44(nostr, pubkey, content);
	return parsePrivateTags(plain);
}

async function decryptNip04(nostr: WindowNostr, pubkey: string, content: string): Promise<string> {
	if (!nostr.nip04) {
		throw new Error('この署名機能は NIP-04 の復号に対応していません');
	}
	return nostr.nip04.decrypt(pubkey, content);
}

async function decryptNip44(nostr: WindowNostr, pubkey: string, content: string): Promise<string> {
	if (!nostr.nip44) {
		throw new Error('この署名機能は NIP-44 の復号に対応していません');
	}
	return nostr.nip44.decrypt(pubkey, content);
}

export async function encryptPrivateTags(tags: string[][]): Promise<string> {
	const pubkey = requirePubkey();
	const nostr = requireNostr();
	// 新規の書き込みはNIP-44のみ。NIP-04は復号の互換性のためだけに残す
	if (!nostr.nip44) {
		throw new Error('この署名機能は NIP-44 の暗号化に対応していません');
	}
	return nostr.nip44.encrypt(pubkey, JSON.stringify(tags));
}
