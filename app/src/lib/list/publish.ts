// src/lib/list/publish.ts
// 下書きの書き込み（署名・送信）。まだ未実装。
// 書き込みボタンを押したときにここを呼ぶ想定で、
// 署名できるか・リスト作者と同一ユーザーかの判定もここで行う。
//
// 手順:
// 1. tags = draft.buildPublicTags()
// 2. content = プライベート側をいじっていなければ draft.sourceContent のまま。
//    いじっていれば encryptPrivateTags(privateTags) で作り直す
// 3. kind / tags / content でイベントを組み立て、署名してリレーへ送る
import type { ListDraft } from './draft.svelte.ts';

export function publishDraft(_draft: ListDraft): Promise<void> {
	return Promise.reject(new Error('書き込みは未実装です'));
}
