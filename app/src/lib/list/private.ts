// src/lib/list/private.ts
// プライベートタグの復号・暗号化（NIP-51）。まだ未実装。
//
// 手順:
// - 復号: contentを復号してJSON配列（タグ配列と同じ形）を得る。
//   暗号方式はNIP-44（作者自身の鍵で共有鍵を作る）。
//   旧方式NIP-04の場合は暗号文に "iv" が含まれることで判別する。
// - 暗号化: プライベートタグのJSON配列を文字列化し、
//   NIP-44で暗号化してcontentに入れる。
//
// 復号が要るのはプライベートタブを開くときと、
// プライベートへ移すときだけ。公開側だけの編集では
// 元のcontentをそのまま付け直すので復号しない。

export function decryptPrivateTags(_content: string): Promise<string[][]> {
	return Promise.reject(new Error('プライベートタグの復号は未実装です'));
}

export function encryptPrivateTags(_tags: string[][]): Promise<string> {
	return Promise.reject(new Error('プライベートタグの暗号化は未実装です'));
}
