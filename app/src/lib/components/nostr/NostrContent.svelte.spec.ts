import { nip19 } from 'nostr-tools';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import NostrContent from './NostrContent.svelte';

describe('NostrContent.svelte', () => {
	it('renders plain text', async () => {
		await render(NostrContent, { content: 'hello world' });

		await expect.element(page.getByText('hello world')).toBeVisible();
	});

	it('renders HTTP URLs as safe external links', async () => {
		await render(NostrContent, { content: 'https://example.com' });

		const link = page.getByRole('link', { name: 'https://example.com' });
		await expect.element(link).toHaveAttribute('href', 'https://example.com');
		await expect.element(link).toHaveAttribute('rel', 'noopener noreferrer');
	});

	it('links public NIP-19 entities to their in-app route', async () => {
		const npub = nip19.npubEncode('a'.repeat(64));
		await render(NostrContent, { content: `nostr:${npub}` });

		await expect
			.element(page.getByRole('link', { name: `nostr:${npub}` }))
			.toHaveAttribute('href', `/${npub}`);
	});

	it('renders tagged custom emoji as images', async () => {
		await render(NostrContent, {
			content: ':wave:',
			tags: [['emoji', 'wave', 'https://example.com/wave.png']]
		});

		await expect
			.element(page.getByRole('img', { name: ':wave:' }))
			.toHaveAttribute('src', 'https://example.com/wave.png');
	});
});
