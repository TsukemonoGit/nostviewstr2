import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import { clearToasts } from '#lib/components/ui/toast.svelte.ts';
import CreateListDialog from './CreateListDialog.svelte';

const publishMock = vi.hoisted(() => vi.fn<typeof import('#lib/list/publish.ts').publishDraft>());
vi.mock('#lib/list/publish.ts', () => ({ publishDraft: publishMock }));

setupJaLocale();

afterEach(() => {
	clearToasts();
	vi.restoreAllMocks();
	publishMock.mockReset();
});

describe('CreateListDialog.svelte', () => {
	it('共通の入力欄からプレビューと検証を行い、作成時にメタ情報を発行する', async () => {
		const published = {
			id: 'published',
			sig: '',
			kind: 30000,
			pubkey: 'a'.repeat(64),
			content: '',
			created_at: 1,
			tags: [['d', 'new']]
		};
		publishMock.mockResolvedValue({ event: published, relays: [] });
		const add = vi.spyOn(eventStore, 'add').mockImplementation((event) => event);
		const oncreated = vi.fn();
		await render(CreateListDialog, {
			open: true,
			kind: 30000,
			pubkey: published.pubkey,
			existing: ['used'],
			oncreated
		});

		await page.getByRole('textbox', { name: 'identifier' }).fill('used');
		await expect.element(page.getByRole('button', { name: '作成' })).toBeDisabled();
		await page.getByRole('textbox', { name: 'identifier' }).fill(' new ');
		await page.getByRole('textbox', { name: 'タイトル' }).fill(' title ');
		await page.getByRole('textbox', { name: '説明' }).fill(' description ');
		await page.getByRole('textbox', { name: '画像URL' }).fill('not a url');
		await page.getByRole('button', { name: '作成' }).click();
		expect(publishMock).not.toHaveBeenCalled();

		const image = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
		await page.getByRole('textbox', { name: '画像URL' }).fill(image);
		await expect.poll(() => document.querySelector('img')?.getAttribute('src')).toBe(image);
		await page.getByRole('button', { name: '作成' }).click();
		await expect.poll(() => oncreated).toHaveBeenCalledWith('new');
		const draft = publishMock.mock.calls[0][0];
		expect([draft.identifier, draft.title, draft.description, draft.image]).toEqual([
			'new',
			'title',
			'description',
			image
		]);
		expect(add).toHaveBeenCalledWith(published);
	});
});
