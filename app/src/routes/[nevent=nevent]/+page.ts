// src/routes/[nevent=nevent]/+page.ts
import { error } from '@sveltejs/kit';
import { nip19 } from 'nostr-tools';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	try {
		const decoded = nip19.decode(params.nevent);
		if (decoded.type === 'note') {
			return {
				id: decoded.data,
				relays: [] as string[],
				author: undefined,
				kind: undefined
			};
		}
		if (decoded.type === 'nevent') {
			const { id, relays, author, kind } = decoded.data;
			return { id, relays: relays ?? [], author, kind };
		}
	} catch {
		// デコード失敗（チェックサム不正など）
	}
	error(404, 'Invalid nevent / note');
};
