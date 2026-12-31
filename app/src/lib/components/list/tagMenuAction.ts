// src/lib/components/list/tagMenuAction.ts
import type { ProfileContent } from 'applesauce-core/helpers';
import type { Event as NostrEvent } from 'nostr-tools';

/** タグのメニューから右パネルを開く操作 */
export type TagMenuAction =
	| { kind: 'profile'; profile: ProfileContent; pubkey: string }
	| { kind: 'userLists'; pubkey: string }
	| { kind: 'json'; event: NostrEvent };
