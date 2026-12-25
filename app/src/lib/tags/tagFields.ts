// src/lib/tags/tagFields.ts
// タグの種類ごとの要素の意味。値はi18nキー。
// 編集画面の項目名など、タグの知識が要る場所はここを参照する。

export const TAG_FIELD_LABELS: Record<string, string[]> = {
	p: ['tagField.pubkey', 'tagField.relayHint', 'tagField.petname'],
	e: ['tagField.eventId', 'tagField.relayHint'],
	a: ['tagField.address', 'tagField.relayHint'],
	t: ['tagField.hashtag'],
	word: ['tagField.word'],
	relay: ['tagField.relayUrl'],
	r: ['tagField.relayUrl', 'tagField.readWrite'],
	group: ['tagField.groupId', 'tagField.relay', 'tagField.name'],
	emoji: ['tagField.shortcode', 'tagField.imageUrl'],
	server: ['tagField.serverUrl']
};
