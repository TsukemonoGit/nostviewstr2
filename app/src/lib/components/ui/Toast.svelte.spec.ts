import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import Toast from './Toast.svelte';
import { clearToasts, toast, toastIn, toastOut, toastStore } from './toast.svelte.ts';

setupJaLocale();

describe('Toast.svelte', () => {
	afterEach(() => {
		clearToasts();
	});

	it('説明文の改行を保持して表示する', async () => {
		await render(Toast);
		toast.error('失敗', { description: '1行目\n2行目' });
		await expect.element(page.getByText(/1行目/)).toBeVisible();
		const description = document.querySelector('[role="alert"] p.text-xs');
		expect(description?.className).toContain('whitespace-pre-line');
		expect(description?.textContent).toContain('1行目');
		expect(description?.textContent).toContain('2行目');
	});

	it('種類と説明文を表示し、error は alert、それ以外は status になる', async () => {
		await render(Toast, { visibleToasts: 10 });
		toast.error('失敗しました', { description: '理由の詳細' });
		toast.success('保存しました');
		toast.info('お知らせ');
		toast.warning('注意');

		await expect.element(page.getByText('失敗しました')).toBeVisible();
		await expect.element(page.getByText('理由の詳細')).toBeVisible();
		await expect.element(page.getByText('保存しました')).toBeVisible();
		await expect.element(page.getByText('お知らせ')).toBeVisible();
		await expect.element(page.getByText('注意')).toBeVisible();
		expect(document.querySelectorAll('[role="alert"]')).toHaveLength(1);
		expect(document.querySelectorAll('[role="status"]')).toHaveLength(3);
	});

	it('アクションボタンで処理を実行して閉じ、closeButton 指定時は閉じるボタンを出す', async () => {
		const onclick = vi.fn();
		await render(Toast);
		toast('削除しました', { id: 'undo', action: { label: '元に戻す', onclick } });

		await page.getByRole('button', { name: '元に戻す' }).click();
		expect(onclick).toHaveBeenCalledOnce();
		await expect.poll(() => toastStore.items).toHaveLength(0);
		await expect.poll(() => document.body.textContent?.includes('削除しました')).toBe(false);

		toast.info('閉じるテスト', { id: 'close', closeButton: true });
		await page.getByRole('button', { name: '閉じる' }).click();
		await expect.poll(() => toastStore.items).toHaveLength(0);
	});

	it('duration で自動消去し、Infinity なら残る', async () => {
		await render(Toast);
		toast.info('すぐ消える', { duration: 120 });
		toast.info('消えない', { duration: Infinity });

		await expect.element(page.getByText('すぐ消える')).toBeVisible();
		await expect
			.poll(() => toastStore.items.some((item) => item.message === 'すぐ消える'))
			.toBe(false);
		expect(toastStore.items.some((item) => item.message === '消えない')).toBe(true);
		await expect.element(page.getByText('消えない')).toBeVisible();
	});

	it('同じ id は増やさず内容を置き換え、自動消去のタイマーもやり直す', async () => {
		await render(Toast);
		toast.error('一度目', { id: 'same', duration: 200 });
		toast.error('二度目', { id: 'same', duration: 500 });

		await expect.element(page.getByText('二度目')).toBeVisible();
		await expect.poll(() => document.body.textContent?.includes('一度目')).toBe(false);
		expect(toastStore.items).toHaveLength(1);

		// 最初のタイマー（200ms）を過ぎても、やり直した500msのタイマーで残っている
		await new Promise((resolve) => setTimeout(resolve, 280));
		expect(toastStore.items).toHaveLength(1);
		await expect.poll(() => toastStore.items).toHaveLength(0);
	});

	it('ホバー中は自動消去を止め、離すと再開する', async () => {
		await render(Toast);
		// 入場アニメーション（320ms）が終わってからホバーできるよう長めにする
		toast.info('読んでね', { duration: 900 });
		const target = page.getByText('読んでね');
		await expect.element(target).toBeVisible();

		await userEvent.hover(target);
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(toastStore.items).toHaveLength(1);

		await userEvent.unhover(target);
		await expect.poll(() => toastStore.items, { timeout: 2000 }).toHaveLength(0);
	});

	it('ホバーを外してもフォーカス中は自動消去しない', async () => {
		await render(Toast);
		toast.info('フォーカス中', { duration: 500, closeButton: true });
		const closeButton = page.getByRole('button', { name: '閉じる' });
		await expect.element(closeButton).toBeVisible();
		const button = closeButton.element() as HTMLButtonElement;
		button.focus();

		const target = page.getByText('フォーカス中');
		await userEvent.hover(target);
		await userEvent.unhover(target);
		// フォーカスが残っているので、残り時間（500ms）を過ぎても消えない
		await new Promise((resolve) => setTimeout(resolve, 650));
		expect(toastStore.items).toHaveLength(1);

		button.blur();
		await expect.poll(() => toastStore.items, { timeout: 2000 }).toHaveLength(0);
	});

	it('表示待ちのトーストは表示されるまで自動消去のタイマーを止める', async () => {
		await render(Toast, { visibleToasts: 2 });
		toast.info('待ち', { id: 'queued', duration: 150 });
		toast.info('表示1', { id: 'visible-1', duration: Infinity });
		toast.info('表示2', { id: 'visible-2', duration: Infinity });

		await expect.element(page.getByText('表示2')).toBeVisible();
		// 表示されていないので150msを過ぎても残る
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(toastStore.items.some((item) => item.id === 'queued')).toBe(true);

		toast.dismiss('visible-2');
		await expect.element(page.getByText('待ち')).toBeVisible();
		await expect.poll(() => toastStore.items.some((item) => item.id === 'queued')).toBe(false);
	});

	it('位置を選択でき、トーストごとに上書きできる', async () => {
		await render(Toast, { position: 'top-left' });
		toast.info('左上');
		toast.info('右下', { position: 'bottom-right' });
		await expect.element(page.getByText('左上')).toBeVisible();
		await expect.element(page.getByText('右下')).toBeVisible();

		expect(document.querySelectorAll('section[aria-label="通知"]')).toHaveLength(1);
		const topLeft = document.querySelector<HTMLElement>('[data-toast-position="top-left"]');
		expect(topLeft?.textContent).toContain('左上');
		expect(topLeft?.className).toContain('justify-start');
		expect(topLeft?.className).toContain('items-start');
		const bottomRight = document.querySelector<HTMLElement>('[data-toast-position="bottom-right"]');
		expect(bottomRight?.textContent).toContain('右下');
		expect(bottomRight?.className).toContain('justify-end');
		expect(bottomRight?.className).toContain('items-end');
	});

	it('入退場はスライド＋フェードで、動きを抑える設定ではフェードだけになる', () => {
		const node = document.createElement('div');
		const enterCss = toastIn(node, { y: 24 }).css as (t: number) => string;
		const exitCss = toastOut(node, { y: 16 }).css as (t: number) => string;

		expect(toastIn(node, { y: 24 }).duration).toBe(320);
		expect(enterCss(0)).toContain('translateY(24.00px)');
		expect(enterCss(0)).toContain('opacity: 0');
		expect(enterCss(1)).toContain('translateY(0.00px)');
		expect(enterCss(1)).toContain('scale(1.0000)');

		expect(toastOut(node, { y: 16 }).duration).toBe(200);
		expect(exitCss(1)).toContain('translateY(0.00px)');
		expect(exitCss(0)).toContain('translateY(16.00px)');

		const reduced = toastIn(node, { y: 24, reduced: true });
		const reducedCss = reduced.css as (t: number) => string;
		expect(reduced.duration).toBe(120);
		expect(reducedCss(0.5)).toBe('opacity: 0.5;');
		expect(toastOut(node, { y: 16, reduced: true }).duration).toBe(120);
	});

	it('visibleToasts を超えた分は隠し、新しいものが消えると古いものが現れる', async () => {
		await render(Toast, { visibleToasts: 2, position: 'top-center' });
		toast.info('1件目', { id: 'first', duration: Infinity });
		toast.info('2件目', { id: 'second', duration: Infinity });
		toast.info('3件目', { id: 'third', duration: Infinity });

		await expect.element(page.getByText('3件目')).toBeVisible();
		await expect.element(page.getByText('2件目')).toBeVisible();
		expect(document.body.textContent).not.toContain('1件目');

		// 上側の位置では新しいトーストを画面端（上）に出す
		const group = document.querySelector<HTMLElement>('[data-toast-position="top-center"]')!;
		expect(group.firstElementChild?.textContent).toContain('3件目');

		toast.dismiss('third');
		await expect.element(page.getByText('1件目')).toBeVisible();
	});
});
