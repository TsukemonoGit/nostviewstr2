// src/routes/[naddr=naddr]/+page.ts
import { error } from '@sveltejs/kit';
import { nip19 } from 'nostr-tools';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	try {
		const { type, data } = nip19.decode(params.naddr);
		if (type === 'naddr') return { address: data };
	} catch {
		// デコード失敗（チェックサム不正など）
	}
	error(404, 'Invalid naddr');
};
