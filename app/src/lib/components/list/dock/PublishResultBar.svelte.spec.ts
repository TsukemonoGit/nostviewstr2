import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import type { RelayPublishResult } from '#lib/list/publish.ts';
import PublishResultBar from './PublishResultBar.svelte';

setupJaLocale();

describe('PublishResultBar.svelte', () => {
	it('全リレー成功なら成功表示とリレー一覧を出し、閉じるでコールバックを呼ぶ', async () => {
		const onclose = vi.fn();
		const relays: RelayPublishResult[] = [
			{ url: 'wss://relay-a.example', status: 'ok' },
			{ url: 'wss://relay-b.example', status: 'ok' }
		];
		await render(PublishResultBar, { relays, onclose });

		await expect.element(page.getByText('書き込みました')).toBeVisible();
		await expect.element(page.getByText('wss://relay-a.example')).toBeVisible();
		await expect.element(page.getByText('wss://relay-b.example')).toBeVisible();

		await page.getByRole('button', { name: '閉じる' }).click();
		expect(onclose).toHaveBeenCalledOnce();
	});

	it('一部失敗では成功件数と拒否・応答なしの理由を表示する', async () => {
		const relays: RelayPublishResult[] = [
			{ url: 'wss://relay-a.example', status: 'ok' },
			{ url: 'wss://relay-b.example', status: 'rejected', notice: 'blocked: spam' },
			{ url: 'wss://relay-c.example', status: 'timeout' }
		];
		await render(PublishResultBar, { relays, onclose: vi.fn() });

		await expect.element(page.getByText('書き込みました（1/3 件のリレーで成功）')).toBeVisible();
		await expect.element(page.getByText('拒否')).toBeVisible();
		await expect.element(page.getByText('blocked: spam')).toBeVisible();
		await expect.element(page.getByText('応答なし')).toBeVisible();
	});

	it('全リレー失敗では失敗表示になる', async () => {
		const relays: RelayPublishResult[] = [
			{ url: 'wss://relay-a.example', status: 'rejected', notice: 'blocked' },
			{ url: 'wss://relay-b.example', status: 'timeout' }
		];
		await render(PublishResultBar, { relays, onclose: vi.fn() });

		await expect.element(page.getByText('書き込めませんでした')).toBeVisible();
	});
});
