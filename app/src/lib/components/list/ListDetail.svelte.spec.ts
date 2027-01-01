import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { finalizeEvent, generateSecretKey, type Event as NostrEvent } from 'nostr-tools';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { auth } from '#lib/nostr/auth.svelte.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import { PublishFailedError } from '#lib/list/publish.ts';
import Toast from '#lib/components/ui/Toast.svelte';
import { clearToasts } from '#lib/components/ui/toast.svelte.ts';
import ListDetail from './ListDetail.svelte';
import '../../../routes/layout.css';

const publishMock = vi.hoisted(() => ({
	publishDraft: vi.fn()
}));

vi.mock('#lib/list/publish.ts', async (importOriginal) => {
	const actual = await importOriginal<typeof import('#lib/list/publish.ts')>();
	return { ...actual, publishDraft: publishMock.publishDraft };
});

// 実物の nostr-login は init で拡張機能チェックやUI初期化を始めるため、テストではモックする
vi.mock('@konemono/nostr-login', () => ({
	init: vi.fn().mockResolvedValue(undefined)
}));

setupJaLocale();

const OWNER = 'a'.repeat(64);

function makeList(...words: string[]): NostrEvent {
	return {
		id: 'list-1',
		pubkey: 'a'.repeat(64),
		created_at: 0,
		kind: 30000,
		tags: [['d', 'mylist'], ...words.map((word) => ['word', word])],
		content: '',
		sig: ''
	};
}

function makeEncryptedList(content: string, ...words: string[]): NostrEvent {
	return { ...makeList(...words), content };
}

function stubDecrypt(decrypt: (pubkey: string, ciphertext: string) => Promise<string>) {
	// private.ts は window.nostr を読む。browser では globalThis === window
	vi.stubGlobal('nostr', { nip44: { encrypt: vi.fn(), decrypt } });
}

// 行の <li> は tabindex="-1" を目印にする（挿入ラインの <li> には付かない）
function rows(): HTMLElement[] {
	return [...document.querySelectorAll<HTMLElement>('li[tabindex="-1"]')];
}

function rowWords(): string[] {
	return rows().map((li) => li.textContent?.match(/word\s*\/?\s*(\w+)/)?.[1] ?? '');
}

function checkbox(index: number) {
	const input = rows()[index]?.querySelector<HTMLInputElement>('input[type="checkbox"]');
	if (!input) throw new Error(`checkbox not found: ${index}`);
	return input;
}

function dialogElement(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="dialog"]');
}

function dialogCheckboxes(): HTMLInputElement[] {
	return [...(dialogElement()?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? [])];
}

function buttonByLabel(scope: ParentNode, label: string): HTMLButtonElement {
	const button = [...scope.querySelectorAll<HTMLButtonElement>('button')].find(
		(candidate) => candidate.getAttribute('aria-label') === label
	);
	if (!button) throw new Error(`button not found: ${label}`);
	return button;
}

// 件数はテキストなので、ドック（div.fixed）の textContent で検証する
function dockText(): string {
	return document.querySelector('div.fixed')?.textContent ?? '';
}

describe('ListDetail.svelte 複数選択', () => {
	beforeEach(() => {
		// 編集操作の権限チェックを通すため、既定では作者本人としてログインしておく
		auth.pubkey = OWNER;
	});

	afterEach(() => {
		auth.pubkey = undefined;
		clearToasts();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		publishMock.publishDraft.mockReset();
	});

	it('一覧パネルから個別解除・ジャンプでき、最後の1件で閉じる', async () => {
		await render(ListDetail, { list: makeList('alpha', 'beta', 'gamma') });

		checkbox(0).click();
		checkbox(1).click();
		await expect.poll(() => dockText()).toContain('2件選択中');
		// 下ドックは画面下固定で、リスト側にドック分の余白が確保される
		expect(document.querySelector('section > div.fixed')).not.toBeNull();
		await expect
			.poll(() => document.querySelector<HTMLElement>('section')?.style.paddingBottom)
			.toMatch(/^\d+(\.\d+)?px$/);

		await page.getByRole('button', { name: '実行' }).click();
		await expect.element(page.getByRole('dialog', { name: '選択中のタグ' })).toBeVisible();
		expect(dialogElement()?.textContent).toContain('alpha');
		expect(dialogElement()?.textContent).toContain('beta');
		expect(dialogElement()?.textContent).not.toContain('gamma');

		// チェックを外すと選択バーの件数も減る
		dialogCheckboxes()[0].click();
		await expect.poll(() => dockText()).toContain('1件選択中');

		// ジャンプでパネルが閉じ、対象行へフォーカスとハイライトが移る（選択は維持）
		buttonByLabel(dialogElement()!, 'リストで表示').click();
		await expect.poll(() => dialogElement()).toBeNull();
		await expect.poll(() => document.activeElement?.textContent).toContain('beta');
		await expect.poll(() => document.activeElement?.tagName).toBe('LI');
		expect(document.activeElement?.className).toContain('outline-primary');
		await expect.poll(() => dockText()).toContain('1件選択中');

		// 最後の1件を解除するとパネルも選択バーも消える
		await page.getByRole('button', { name: '実行' }).click();
		await expect.element(page.getByRole('dialog', { name: '選択中のタグ' })).toBeVisible();
		dialogCheckboxes()[0].click();
		await expect.poll(() => dialogElement()).toBeNull();
		await expect.poll(() => dockText()).not.toContain('件選択中');
	});

	it('未ログインで編集操作を押すとログインUIを開き、案内を表示して編集を始めない', async () => {
		auth.pubkey = undefined;
		const getPublicKey = vi.fn().mockRejectedValue(new Error('Rejected by user'));
		vi.stubGlobal('nostr', { getPublicKey });
		await render(ListDetail, { list: makeList('alpha', 'beta') });
		await render(Toast);

		checkbox(0).click();

		await expect.element(page.getByText('編集するにはログインが必要です')).toBeVisible();
		// 汎用トーストで画面下中央に表示する
		const viewport = document.querySelector<HTMLElement>('[data-toast-position="bottom-center"]');
		expect(viewport?.textContent).toContain('編集するにはログインが必要です');
		expect(viewport?.className).toContain('justify-end');
		expect(viewport?.className).toContain('items-center');
		expect(getPublicKey).toHaveBeenCalled();
		expect(checkbox(0).checked).toBe(false);
		expect(dockText()).not.toContain('件選択中');

		// 閉じるボタンで手動でも消せる（指定時間で自動消去もされる）
		const closeButton = document.querySelector<HTMLButtonElement>('[role="alert"] button');
		expect(closeButton).not.toBeNull();
		closeButton?.click();
		await expect.poll(() => document.querySelector('[role="alert"]')).toBeNull();
	});

	it('作者以外が編集操作を押すと案内を表示して編集を始めない', async () => {
		auth.pubkey = 'b'.repeat(64);
		await render(ListDetail, { list: makeList('alpha', 'beta') });
		await render(Toast);

		checkbox(0).click();

		await expect
			.element(page.getByText('このリストの作者ではないため編集できません'))
			.toBeVisible();
		const alert = document.querySelector('[role="alert"]');
		expect(alert).not.toBeNull();
		expect(alert?.className).toContain('border-error/60');
		expect(checkbox(0).checked).toBe(false);
		expect(dockText()).not.toContain('件選択中');
	});

	it('選択パネルで解除がブロックされたらチェックを戻し、選択を残す', async () => {
		await render(ListDetail, { list: makeList('alpha', 'beta') });
		await render(Toast);
		checkbox(0).click();
		await expect.poll(() => dockText()).toContain('1件選択中');
		await page.getByRole('button', { name: '実行' }).click();
		await expect.element(page.getByRole('dialog', { name: '選択中のタグ' })).toBeVisible();

		auth.pubkey = 'b'.repeat(64);
		const panelCheckbox = dialogCheckboxes()[0];
		panelCheckbox.click();

		await expect
			.element(page.getByText('このリストの作者ではないため編集できません'))
			.toBeVisible();
		await expect.poll(() => panelCheckbox.checked).toBe(true);
		expect(dockText()).toContain('1件選択中');
	});

	it('タブを切り替えるとジャンプのハイライトが消える', async () => {
		await render(ListDetail, { list: makeList('alpha', 'beta') });

		checkbox(0).click();
		await page.getByRole('button', { name: '実行' }).click();
		buttonByLabel(dialogElement()!, 'リストで表示').click();
		await expect.poll(() => document.activeElement?.className).toContain('outline-primary');

		await page.getByRole('tab', { name: 'プライベート' }).click();
		await page.getByRole('tab', { name: 'パブリック' }).click();
		await expect.poll(() => document.querySelector('li.outline-primary')).toBeNull();
	});

	it('長いリストを仮想表示し、画面外の選択行へジャンプできる', async () => {
		await render(ListDetail, {
			list: makeList(...Array.from({ length: 200 }, (_, index) => `item${index}`))
		});
		await expect.poll(() => rowWords()).toContain('item0');
		expect(rows().length).toBeLessThan(40);
		checkbox(0).click();
		await expect.poll(() => dockText()).toContain('1件選択中');

		window.scrollTo(0, document.documentElement.scrollHeight);
		await expect.poll(() => rowWords()).toContain('item199');
		expect(rows().length).toBeLessThan(40);
		expect(rowWords()).not.toContain('item0');

		await page.getByRole('button', { name: '実行' }).click();
		buttonByLabel(dialogElement()!, 'リストで表示').click();
		await expect.poll(() => document.activeElement?.textContent).toContain('item0');
		expect(document.activeElement?.className).toContain('outline-primary');
		expect(dockText()).toContain('1件選択中');
	});

	it('長いリストでは画面内のイベントだけ取得し、スクロール後に続きを取得する', async () => {
		const ids = Array.from({ length: 200 }, (_, index) =>
			(10000 + index).toString(16).padStart(64, '0')
		);
		const expandedEvent = finalizeEvent(
			{ kind: 1, created_at: 1, tags: [], content: 'long event content\n'.repeat(30) },
			generateSecretKey()
		);
		ids[0] = expandedEvent.id;
		const originalLoader = eventStore.eventLoader;
		const loader = vi.fn<NonNullable<typeof eventStore.eventLoader>>().mockResolvedValue(undefined);
		eventStore.eventLoader = loader;
		try {
			await render(ListDetail, {
				list: { ...makeList(), tags: [['d', 'mylist'], ...ids.map((id) => ['e', id])] }
			});
			await expect.poll(() => loader.mock.calls.length).toBeGreaterThan(0);
			expect(loader.mock.calls.length).toBeLessThan(30);
			expect(
				loader.mock.calls.some(([pointer]) => 'id' in pointer && pointer.id === ids[199])
			).toBe(false);
			await expect
				.poll(() => loader.mock.calls.some(([pointer]) => 'id' in pointer && pointer.id === ids[0]))
				.toBe(true);

			const firstRow = rows().find((row) => row.dataset.index === '0');
			expect(firstRow).toBeDefined();
			const initialHeight = firstRow!.getBoundingClientRect().height;
			expect(eventStore.add(expandedEvent)).not.toBeNull();
			await expect
				.poll(() => firstRow!.getBoundingClientRect().height)
				.toBeGreaterThan(initialHeight);
			await expect
				.poll(() => {
					const secondRow = rows().find((row) => row.dataset.index === '1');
					return secondRow
						? secondRow.getBoundingClientRect().top - firstRow!.getBoundingClientRect().bottom
						: -1;
				})
				.toBeGreaterThanOrEqual(0);
			await new Promise<void>((resolve) =>
				requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
			);
			const expandedHeight = firstRow!.getBoundingClientRect().height;
			const firstBottom = window.scrollY + firstRow!.getBoundingClientRect().bottom;
			const firstRequests = loader.mock.calls.filter(
				([pointer]) => 'id' in pointer && pointer.id === ids[0]
			).length;

			window.scrollTo(0, document.documentElement.scrollHeight);
			await expect
				.poll(() =>
					loader.mock.calls.some(([pointer]) => 'id' in pointer && pointer.id === ids[199])
				)
				.toBe(true);
			expect(loader.mock.calls.length).toBeLessThan(50);
			await expect.poll(() => rows().some((row) => row.dataset.index === '0')).toBe(false);

			window.scrollTo(0, firstBottom + 32);
			await expect.poll(() => rows().some((row) => row.dataset.index === '0')).toBe(true);
			const returnedRow = rows().find((row) => row.dataset.index === '0')!;
			expect(returnedRow.getBoundingClientRect().bottom).toBeLessThan(0);
			expect(returnedRow.querySelector('article')).toBeNull();
			expect(Math.abs(returnedRow.getBoundingClientRect().height - expandedHeight)).toBeLessThan(2);
			expect(
				loader.mock.calls.filter(([pointer]) => 'id' in pointer && pointer.id === ids[0]).length
			).toBe(firstRequests);

			window.scrollTo(0, 0);
			await expect
				.poll(() => rows().find((row) => row.dataset.index === '0')?.textContent)
				.toContain('long event content');
		} finally {
			eventStore.eventLoader = originalLoader;
		}
	});

	it('タブを切り替えると選択はリセットされる', async () => {
		await render(ListDetail, { list: makeList('alpha', 'beta') });

		checkbox(0).click();
		await expect.poll(() => dockText()).toContain('1件選択中');

		await page.getByRole('tab', { name: 'プライベート' }).click();
		await expect.poll(() => dockText()).not.toContain('件選択中');

		await page.getByRole('tab', { name: 'パブリック' }).click();
		expect(checkbox(0).checked).toBe(false);
	});

	it('一括削除で選択中のタグが消え、選択も解除される', async () => {
		await render(ListDetail, { list: makeList('alpha', 'beta', 'gamma') });

		checkbox(0).click();
		checkbox(1).click();
		await page.getByRole('button', { name: '実行' }).click();
		await page.getByRole('button', { name: '削除' }).click();

		await expect.poll(() => rowWords()).toEqual(['gamma']);
		await expect.poll(() => dockText()).not.toContain('件選択中');
	});

	it('一括移動で選択中のタグをまとめてプライベートへ移せる', async () => {
		await render(ListDetail, { list: makeList('alpha', 'beta', 'gamma') });

		checkbox(0).click();
		checkbox(2).click();
		await page.getByRole('button', { name: '実行' }).click();
		await page.getByRole('button', { name: '移動' }).click();
		await expect.element(page.getByRole('dialog', { name: '2件を移動' })).toBeVisible();
		await page.getByRole('button', { name: 'プライベートへ移す' }).click();

		await expect.poll(() => rowWords()).toEqual(['beta']);
		await expect.poll(() => dockText()).not.toContain('件選択中');

		// 移動先の確認: 削除ではなくプライベート側に順番どおり残っていること
		await page.getByRole('tab', { name: 'プライベート' }).click();
		await expect.poll(() => rowWords()).toEqual(['alpha', 'gamma']);
	});

	it('複数件をまとめて並べ替えられる', async () => {
		await render(ListDetail, { list: makeList('alpha', 'beta', 'gamma') });

		checkbox(0).click();
		checkbox(2).click();
		await page.getByRole('button', { name: '実行' }).click();
		await page.getByRole('button', { name: '移動' }).click();
		await expect.element(page.getByRole('dialog', { name: '2件を移動' })).toBeVisible();
		await page.getByRole('button', { name: '選択した2件をまとめて並べ替える' }).click();
		await page.getByRole('button', { name: '末尾に差し込む' }).click();

		await expect.poll(() => rowWords()).toEqual(['beta', 'alpha', 'gamma']);
	});

	it('並べ替え中に元イベントが更新されたら移動モードを解除する', async () => {
		const screen = await render(ListDetail, { list: makeList('alpha', 'beta') });

		checkbox(0).click();
		await page.getByRole('button', { name: '実行' }).click();
		await page.getByRole('button', { name: '移動' }).click();
		await page.getByRole('button', { name: '同じリスト内で位置を変える' }).click();
		await expect.element(page.getByRole('button', { name: '中止' })).toBeVisible();

		// 未 dirty のまま新しい id のイベントが届くと下書きが作り直される
		await screen.rerender({ list: { ...makeList('alpha', 'beta'), id: 'list-2' } });

		await expect.element(page.getByRole('button', { name: '中止' })).not.toBeInTheDocument();
		expect(page.getByRole('button', { name: 'ここに差し込む' }).elements()).toHaveLength(0);
		await expect.poll(() => dockText()).not.toContain('件選択中');
	});

	it('作者本人がプライベートタブを開くと復号してタグを表示する', async () => {
		auth.pubkey = OWNER;
		const decrypt = vi.fn().mockResolvedValue('[["word","secret"]]');
		stubDecrypt(decrypt);
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });

		await page.getByRole('tab', { name: 'プライベート' }).click();

		await expect.poll(() => rowWords()).toEqual(['secret']);
		expect(decrypt).toHaveBeenCalledWith(OWNER, 'cipher');
	});

	it('復号に失敗したらトーストでエラーを表示し、再試行で表示できる', async () => {
		auth.pubkey = OWNER;
		const decrypt = vi
			.fn()
			.mockRejectedValueOnce(new Error('signer failed'))
			.mockResolvedValueOnce('[["word","secret"]]');
		stubDecrypt(decrypt);
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });
		await render(Toast);

		await page.getByRole('tab', { name: 'プライベート' }).click();
		await expect.element(page.getByRole('button', { name: '再試行' })).toBeVisible();
		const toast = document.querySelector('[data-toast-position="bottom-center"]');
		expect(toast?.textContent).toContain('プライベートタグを復号できませんでした');
		expect(toast?.textContent).toContain('signer failed');

		await page.getByRole('button', { name: '再試行' }).click();
		await expect.poll(() => rowWords()).toEqual(['secret']);
	});

	it('復号エラーのトーストを閉じてもタブ内の再試行から復号できる', async () => {
		auth.pubkey = OWNER;
		const decrypt = vi
			.fn()
			.mockRejectedValueOnce(new Error('signer failed'))
			.mockResolvedValueOnce('[["word","secret"]]');
		stubDecrypt(decrypt);
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });
		await render(Toast);

		await page.getByRole('tab', { name: 'プライベート' }).click();
		await expect.element(page.getByRole('button', { name: '再試行' })).toBeVisible();

		const closeButton = document.querySelector<HTMLButtonElement>(
			'[role="alert"] button[aria-label="閉じる"]'
		);
		expect(closeButton).not.toBeNull();
		closeButton?.click();
		await expect.poll(() => document.querySelector('[role="alert"]')).toBeNull();

		// 通知を閉じてもタブ内の再試行ボタンは残る
		await page.getByRole('button', { name: '再試行' }).click();
		await expect.poll(() => rowWords()).toEqual(['secret']);
	});

	it('別のリストへ切り替わると前のリストの復号エラートーストを閉じる', async () => {
		auth.pubkey = OWNER;
		stubDecrypt(vi.fn().mockRejectedValue(new Error('signer failed')));
		const rendered = await render(ListDetail, {
			list: makeEncryptedList('cipher', 'alpha')
		});
		await render(Toast);

		await page.getByRole('tab', { name: 'プライベート' }).click();
		await expect
			.poll(() => document.querySelector('[role="alert"]')?.textContent ?? '')
			.toContain('signer failed');

		await rendered.rerender({ list: { ...makeList('beta'), id: 'list-2' } });
		await expect.poll(() => document.querySelector('[role="alert"]')).toBeNull();
		await page.getByRole('tab', { name: 'パブリック' }).click();
		await expect.poll(() => rowWords()).toEqual(['beta']);
	});

	it('空contentのリストへ保存した後、ログアウトで非公開表示が消える', async () => {
		auth.pubkey = OWNER;
		const addSpy = vi.spyOn(eventStore, 'add').mockImplementation((event) => event);
		const published = { ...makeList('alpha'), id: 'published-id', content: 'encrypted-cipher' };
		publishMock.publishDraft.mockResolvedValue({
			event: published,
			relays: [{ url: 'wss://relay.example', status: 'ok' }]
		});
		await render(ListDetail, { list: makeList('alpha') });
		await render(Toast);

		// 空contentなので未復号でもプライベートタブを開ける
		await page.getByRole('tab', { name: 'プライベート' }).click();
		await expect.element(page.getByText('タグがありません。')).toBeVisible();

		// 書き込めるようタイトルを編集して dirty にする
		await page.getByRole('button', { name: 'リストメニュー' }).click();
		await page.getByRole('menuitem', { name: 'リスト情報を編集' }).click();
		await page.getByRole('textbox', { name: 'タイトル' }).fill('更新');
		await page.getByRole('button', { name: '適用' }).click();
		await page.getByRole('button', { name: '書き込む' }).click();
		await expect.element(page.getByText('書き込みました')).toBeVisible();
		const toast = document.querySelector('[data-toast-position="bottom-center"]');
		expect(toast?.textContent).toContain('wss://relay.example 成功');
		expect(addSpy).toHaveBeenCalledWith(published);

		// 保存でcontentが空→暗号文に変わっても、ログアウトを監視して非公開表示を消す
		auth.pubkey = undefined;
		await expect
			.element(page.getByText('ログインするとプライベートタグを表示できます'))
			.toBeVisible();
	});

	it('一部リレーだけ成功した書き込みは警告トーストでリレー別結果を表示する', async () => {
		auth.pubkey = OWNER;
		vi.spyOn(eventStore, 'add').mockImplementation((event) => event);
		const relays = [
			{ url: 'wss://relay-a.example', status: 'ok' as const },
			{ url: 'wss://relay-b.example', status: 'rejected' as const, notice: 'blocked' },
			{ url: 'wss://relay-c.example', status: 'timeout' as const }
		];
		publishMock.publishDraft.mockResolvedValue({
			event: { ...makeList('alpha'), id: 'published-id' },
			relays
		});
		await render(ListDetail, { list: makeList('alpha') });
		await render(Toast);

		await page.getByRole('button', { name: 'リストメニュー' }).click();
		await page.getByRole('menuitem', { name: 'リスト情報を編集' }).click();
		await page.getByRole('textbox', { name: 'タイトル' }).fill('更新');
		await page.getByRole('button', { name: '適用' }).click();
		await page.getByRole('button', { name: '書き込む' }).click();

		await expect.element(page.getByText('書き込みました（1/3 件のリレーで成功）')).toBeVisible();
		const toast = document.querySelector('[data-toast-position="bottom-center"]');
		expect(toast?.textContent).toContain('wss://relay-a.example 成功');
		expect(toast?.textContent).toContain('× wss://relay-b.example 拒否 blocked');
		expect(toast?.textContent).toContain('− wss://relay-c.example 応答なし');
		// 下ドックには結果バーを出さない（未保存が解けたのでドック自体が消える）
		expect(dockText()).not.toContain('書き込みました');
	});

	it('全リレー失敗時はエラートーストに理由とリレー別結果を表示する', async () => {
		auth.pubkey = OWNER;
		const relays = [
			{ url: 'wss://relay-a.example', status: 'rejected' as const, notice: 'blocked' },
			{ url: 'wss://relay-b.example', status: 'timeout' as const }
		];
		publishMock.publishDraft.mockRejectedValue(
			new PublishFailedError('すべてのリレーに拒否されました', relays)
		);
		await render(ListDetail, { list: makeList('alpha') });
		await render(Toast);

		await page.getByRole('button', { name: 'リストメニュー' }).click();
		await page.getByRole('menuitem', { name: 'リスト情報を編集' }).click();
		await page.getByRole('textbox', { name: 'タイトル' }).fill('更新');
		await page.getByRole('button', { name: '適用' }).click();
		await page.getByRole('button', { name: '書き込む' }).click();

		await expect.element(page.getByText('書き込めませんでした')).toBeVisible();
		const alert = document.querySelector('[role="alert"]');
		expect(alert?.textContent).toContain('すべてのリレーに拒否されました');
		expect(alert?.textContent).toContain('× wss://relay-a.example 拒否 blocked');
		expect(alert?.textContent).toContain('− wss://relay-b.example 応答なし');
		// 失敗しても下書きは残り、ドック内に重複した失敗表示は出さない
		expect(dockText()).not.toContain('書き込めませんでした');
		await expect.element(page.getByRole('button', { name: '書き込む' })).toBeEnabled();
	});

	it('リレー以外の理由で書き込みに失敗したらエラートーストに詳細を表示する', async () => {
		auth.pubkey = OWNER;
		publishMock.publishDraft.mockRejectedValue(new Error('署名機能が利用できません'));
		await render(ListDetail, { list: makeList('alpha') });
		await render(Toast);

		await page.getByRole('button', { name: 'リストメニュー' }).click();
		await page.getByRole('menuitem', { name: 'リスト情報を編集' }).click();
		await page.getByRole('textbox', { name: 'タイトル' }).fill('更新');
		await page.getByRole('button', { name: '適用' }).click();
		await page.getByRole('button', { name: '書き込む' }).click();

		await expect.element(page.getByText('書き込みに失敗しました')).toBeVisible();
		await expect.element(page.getByText('署名機能が利用できません')).toBeVisible();
	});

	it('未保存の変更がある状態で書き込めないアカウントになるとトーストで通知する', async () => {
		auth.pubkey = OWNER;
		await render(ListDetail, { list: makeList('alpha') });
		await render(Toast);

		await page.getByRole('button', { name: 'リストメニュー' }).click();
		await page.getByRole('menuitem', { name: 'リスト情報を編集' }).click();
		await page.getByRole('textbox', { name: 'タイトル' }).fill('更新');
		await page.getByRole('button', { name: '適用' }).click();
		await expect.element(page.getByRole('button', { name: '書き込む' })).toBeEnabled();

		auth.pubkey = 'b'.repeat(64);
		await expect
			.element(page.getByText('このリストの作者ではないため書き込めません'))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: '書き込む' })).toBeDisabled();

		auth.pubkey = undefined;
		await expect.element(page.getByText('ログインすると書き込めます')).toBeVisible();
		// 未保存変更がドックに残っている間はインラインで重複表示しない
		expect(dockText()).not.toContain('ログインすると書き込めます');
	});

	it('未ログインではプライベートタグを復号せず案内を表示する', async () => {
		auth.pubkey = undefined;
		const decrypt = vi.fn();
		stubDecrypt(decrypt);
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });

		await page.getByRole('tab', { name: 'プライベート' }).click();

		await expect
			.element(page.getByText('ログインするとプライベートタグを表示できます'))
			.toBeVisible();
		expect(decrypt).not.toHaveBeenCalled();
	});

	it('他人のリストのプライベートタグは復号しない', async () => {
		auth.pubkey = 'b'.repeat(64);
		const decrypt = vi.fn();
		stubDecrypt(decrypt);
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });

		await page.getByRole('tab', { name: 'プライベート' }).click();

		await expect
			.element(page.getByText('このリストの作者ではないため、プライベートタグは表示できません'))
			.toBeVisible();
		expect(decrypt).not.toHaveBeenCalled();
	});

	it('移動パネルを開くと復号してプライベートへ移せるようになる', async () => {
		auth.pubkey = OWNER;
		const decrypt = vi.fn().mockResolvedValue('[]');
		stubDecrypt(decrypt);
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });

		checkbox(0).click();
		await page.getByRole('button', { name: '実行' }).click();
		await page.getByRole('button', { name: '移動' }).click();

		await expect.element(page.getByRole('button', { name: 'プライベートへ移す' })).toBeEnabled();
		expect(decrypt).toHaveBeenCalledWith(OWNER, 'cipher');
	});

	it('移動パネルで復号に失敗したらトーストとパネル内に失敗理由と再試行を表示する', async () => {
		auth.pubkey = OWNER;
		const decrypt = vi
			.fn()
			.mockRejectedValueOnce(new Error('signer failed'))
			.mockResolvedValueOnce('[]');
		stubDecrypt(decrypt);
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });
		await render(Toast);

		checkbox(0).click();
		await page.getByRole('button', { name: '実行' }).click();
		await page.getByRole('button', { name: '移動' }).click();

		const toast = document.querySelector('[data-toast-position="bottom-center"]');
		expect(toast?.textContent).toContain('プライベートタグを復号できませんでした');
		expect(toast?.textContent).toContain('signer failed');
		await expect.element(page.getByRole('button', { name: 'プライベートへ移す' })).toBeDisabled();
		// キーボードでも再試行できるよう、再試行ボタンはダイアログの内側にある
		const retry = page.getByRole('button', { name: '再試行' });
		await expect.element(retry).toBeVisible();
		expect((retry.element() as HTMLElement).closest('[role="dialog"]')).not.toBeNull();

		await retry.click();
		await expect.element(page.getByRole('button', { name: 'プライベートへ移す' })).toBeEnabled();
		expect(decrypt).toHaveBeenCalledTimes(2);
	});

	it('復号後にアカウントが切り替わったりログアウトしたらタグを表示しない', async () => {
		auth.pubkey = OWNER;
		stubDecrypt(vi.fn().mockResolvedValue('[["word","secret"]]'));
		await render(ListDetail, { list: makeEncryptedList('cipher', 'alpha') });

		await page.getByRole('tab', { name: 'プライベート' }).click();
		await expect.poll(() => rowWords()).toEqual(['secret']);

		auth.pubkey = 'b'.repeat(64);
		await expect
			.element(page.getByText('このリストの作者ではないため、プライベートタグは表示できません'))
			.toBeVisible();
		expect(rowWords()).toEqual([]);

		auth.pubkey = undefined;
		await expect
			.element(page.getByText('ログインするとプライベートタグを表示できます'))
			.toBeVisible();
	});
});
