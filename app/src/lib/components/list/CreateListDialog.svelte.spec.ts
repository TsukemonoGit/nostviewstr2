import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import { clearToasts } from '#lib/components/ui/toast.svelte.ts';
import Toast from '#lib/components/ui/Toast.svelte';
import CreateListDialog from './CreateListDialog.svelte';

const publishMock = vi.hoisted(() => vi.fn<typeof import('#lib/list/publish.ts').publishDraft>());
const checkMock = vi.hoisted(() =>
	vi.fn<typeof import('#lib/list/checkNewList.ts').checkNewList>()
);
vi.mock('#lib/list/publish.ts', () => ({ publishDraft: publishMock }));
vi.mock('#lib/list/checkNewList.ts', () => ({ checkNewList: checkMock }));

setupJaLocale();

afterEach(() => {
	clearToasts();
	vi.restoreAllMocks();
	publishMock.mockReset();
	checkMock.mockReset();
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
		checkMock.mockResolvedValue({ exists: false, writeRelays: ['wss://relay.example'] });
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
		expect(checkMock).toHaveBeenCalledWith(30000, published.pubkey, 'new');
		expect(publishMock).toHaveBeenCalledWith(draft, {
			checkedWriteRelays: ['wss://relay.example']
		});
	});

	it('一覧にまだない既存リストが見つかった場合は発行しない', async () => {
		checkMock.mockResolvedValue({ exists: true, writeRelays: ['wss://relay.example'] });
		await render(CreateListDialog, {
			open: true,
			kind: 30000,
			pubkey: 'a'.repeat(64),
			existing: [],
			oncreated: vi.fn()
		});
		await render(Toast);
		await page.getByRole('textbox', { name: 'identifier' }).fill('existing');
		await page.getByRole('button', { name: '作成' }).click();

		await expect.element(page.getByText('同じidentifierのリストがあります')).toBeVisible();
		expect(publishMock).not.toHaveBeenCalled();
	});

	it('既存リストを確認できなかった場合は発行しない', async () => {
		checkMock.mockRejectedValue(new Error('確認に失敗しました'));
		await render(CreateListDialog, {
			open: true,
			kind: 10003,
			pubkey: 'a'.repeat(64),
			existing: [],
			oncreated: vi.fn()
		});
		await render(Toast);
		await page.getByRole('button', { name: '作成' }).click();

		await expect.element(page.getByText('確認に失敗しました')).toBeVisible();
		expect(checkMock).toHaveBeenCalledWith(10003, 'a'.repeat(64), '');
		expect(publishMock).not.toHaveBeenCalled();
	});

	it('確認中に対象のkindが変わった場合は発行しない', async () => {
		let resolveCheck: (value: { exists: boolean; writeRelays: string[] }) => void = () => {
			throw new Error('確認が開始されていません');
		};
		checkMock.mockReturnValue(
			new Promise((resolve) => {
				resolveCheck = resolve;
			})
		);
		const props = {
			open: true,
			kind: 10003,
			pubkey: 'a'.repeat(64),
			existing: [],
			oncreated: vi.fn()
		};
		const rendered = await render(CreateListDialog, props);
		await render(Toast);
		await page.getByRole('button', { name: '作成' }).click();
		await rendered.rerender({ ...props, kind: 10004 });
		resolveCheck({ exists: false, writeRelays: ['wss://relay.example'] });

		await expect
			.element(page.getByText('対象のリストが変更されました。もう一度お試しください'))
			.toBeVisible();
		expect(publishMock).not.toHaveBeenCalled();
	});
});
