// lib/nostr/relays.ts

// kind 10002 を最初に探しに行くリレー。ユーザーのリレー一覧がまだ分からないときに使う
export const bootstrapRelays = ['wss://relay.lumilumi.app'];

export const search10002Relays = [
	'wss://purplepag.es',
	'wss://indexer.coracle.social',
	'wss://directory.yabu.me',
	'wss://user.kindpag.es',
	'wss://profiles.nostr1.com'
];
