import type { Event as NostrEvent } from 'nostr-tools';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import EventBody from './EventBody.svelte';

function makeEvent(kind: number, content: string): NostrEvent {
	return {
		id: 'event-id',
		pubkey: 'pubkey',
		created_at: 1,
		kind,
		tags: [],
		content,
		sig: 'signature'
	};
}

describe('EventBody.svelte', () => {
	it.each([
		1, 42, 1111, 1311, 6, 16, 7, 30023, 1063, 31922, 31923, 31924, 31925, 9734, 9735, 13, 14, 15,
		1059, 5, 43, 44, 1984, 30001
	])('displays event content for kind %i', async (kind) => {
		const content = `content for kind ${kind}`;
		await render(EventBody, { event: makeEvent(kind, content) });

		await expect.element(page.getByText(content)).toBeVisible();
	});
});
