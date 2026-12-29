import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { auth } from '#lib/nostr/auth.svelte.ts';
import { decryptPrivateTags, encryptPrivateTags } from './private.ts';

const PUBKEY = 'a'.repeat(64);

function stubSigner(signer: {
	nip44?: {
		encrypt: (pubkey: string, plaintext: string) => Promise<string>;
		decrypt: (pubkey: string, ciphertext: string) => Promise<string>;
	};
	nip04?: {
		encrypt: (pubkey: string, plaintext: string) => Promise<string>;
		decrypt: (pubkey: string, ciphertext: string) => Promise<string>;
	};
}) {
	vi.stubGlobal('window', { nostr: signer });
}

describe('private', () => {
	beforeEach(() => {
		auth.pubkey = PUBKEY;
	});

	afterEach(() => {
		auth.pubkey = undefined;
		vi.unstubAllGlobals();
	});

	it('NIP-44のcontentを自分自身のpubkeyで復号してタグ配列を返す', async () => {
		const decrypt = vi.fn().mockResolvedValue('[["word","alpha"],["emoji","cat","url"]]');
		stubSigner({ nip44: { encrypt: vi.fn(), decrypt } });

		await expect(decryptPrivateTags('ciphertext')).resolves.toEqual([
			['word', 'alpha'],
			['emoji', 'cat', 'url']
		]);
		expect(decrypt).toHaveBeenCalledWith(PUBKEY, 'ciphertext');
	});

	it('?iv= を含む旧NIP-04のcontentはNIP-04で復号する', async () => {
		const decrypt04 = vi.fn().mockResolvedValue('[]');
		const decrypt44 = vi.fn();
		stubSigner({
			nip04: { encrypt: vi.fn(), decrypt: decrypt04 },
			nip44: { encrypt: vi.fn(), decrypt: decrypt44 }
		});

		await expect(decryptPrivateTags('cipher?iv=abc')).resolves.toEqual([]);
		expect(decrypt04).toHaveBeenCalledWith(PUBKEY, 'cipher?iv=abc');
		expect(decrypt44).not.toHaveBeenCalled();
	});

	it('空のcontentはログインなしでも空配列を返す', async () => {
		auth.pubkey = undefined;
		await expect(decryptPrivateTags('')).resolves.toEqual([]);
	});

	it('暗号化はタグ配列をJSON文字列にしてNIP-44で暗号化する', async () => {
		const encrypt = vi.fn().mockResolvedValue('encrypted');
		stubSigner({ nip44: { encrypt, decrypt: vi.fn() } });
		const tags = [
			['word', 'alpha'],
			['emoji', 'cat', 'url']
		];

		await expect(encryptPrivateTags(tags)).resolves.toBe('encrypted');
		expect(encrypt).toHaveBeenCalledWith(PUBKEY, JSON.stringify(tags));
	});

	it('未ログインでは復号・暗号化とも拒否する', async () => {
		auth.pubkey = undefined;
		stubSigner({ nip44: { encrypt: vi.fn(), decrypt: vi.fn() } });

		await expect(decryptPrivateTags('ciphertext')).rejects.toThrow('ログイン');
		await expect(encryptPrivateTags([])).rejects.toThrow('ログイン');
	});

	it('window.nostrがない場合は拒否する', async () => {
		vi.stubGlobal('window', {});

		await expect(decryptPrivateTags('ciphertext')).rejects.toThrow('window.nostr');
		await expect(encryptPrivateTags([])).rejects.toThrow('window.nostr');
	});

	it('signerがNIP-44非対応なら復号・暗号化とも拒否する', async () => {
		stubSigner({ nip04: { encrypt: vi.fn(), decrypt: vi.fn().mockResolvedValue('[]') } });

		await expect(decryptPrivateTags('ciphertext')).rejects.toThrow('NIP-44');
		await expect(encryptPrivateTags([])).rejects.toThrow('NIP-44');
	});

	it('NIP-04のcontentでsignerがNIP-04非対応なら拒否する', async () => {
		stubSigner({ nip44: { encrypt: vi.fn(), decrypt: vi.fn() } });

		await expect(decryptPrivateTags('cipher?iv=abc')).rejects.toThrow('NIP-04');
	});

	it('復号結果がJSONでない場合は拒否する', async () => {
		stubSigner({
			nip44: { encrypt: vi.fn(), decrypt: vi.fn().mockResolvedValue('not-json') }
		});

		await expect(decryptPrivateTags('ciphertext')).rejects.toThrow('JSON');
	});

	it('復号結果がタグ配列の形でない場合は拒否する', async () => {
		const decrypt = vi.fn().mockResolvedValueOnce('{"a":1}').mockResolvedValueOnce('[["word",1]]');
		stubSigner({ nip44: { encrypt: vi.fn(), decrypt } });

		await expect(decryptPrivateTags('ciphertext')).rejects.toThrow('形式');
		await expect(decryptPrivateTags('ciphertext')).rejects.toThrow('形式');
	});
});
