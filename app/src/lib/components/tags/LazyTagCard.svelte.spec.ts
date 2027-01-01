import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { setupJaLocale } from '#lib/i18n/testLocale.ts';
import { eventStore } from '#lib/nostr/eventStore.ts';
import LazyTagCard from './LazyTagCard.svelte';

setupJaLocale();

const originalLoader = eventStore.eventLoader;
let host: HTMLElement | undefined;

afterEach(() => {
	eventStore.eventLoader = originalLoader;
	host?.remove();
	host = undefined;
	window.scrollTo(0, 0);
	vi.restoreAllMocks();
});

describe('LazyTagCard', () => {
	it.each([
		['e', 'b'.repeat(64)],
		['p', 'c'.repeat(64)],
		['a', `30023:${'d'.repeat(64)}:example`]
	])('%s タグは画面に入るまで取得しない', async (type, value) => {
		const loader = vi.fn().mockResolvedValue(undefined);
		eventStore.eventLoader = loader;
		host = document.createElement('div');
		host.style.marginTop = '200vh';
		document.body.append(host);
		await render(LazyTagCard, { tag: [type, value] }, { baseElement: host });

		await new Promise((resolve) => setTimeout(resolve, 150));
		expect(loader).not.toHaveBeenCalled();

		host.scrollIntoView();
		await expect.poll(() => loader.mock.calls.length).toBeGreaterThan(0);
	});

	it('画面外でタグが変更された場合、新しい参照は再び表示されるまで取得しない', async () => {
		const loader = vi.fn().mockResolvedValue(undefined);
		eventStore.eventLoader = loader;
		host = document.createElement('div');
		host.style.marginTop = '200vh';
		document.body.append(host);
		const screen = await render(LazyTagCard, { tag: ['e', 'e'.repeat(64)] }, { baseElement: host });
		host.scrollIntoView();
		await expect.poll(() => loader.mock.calls.length).toBeGreaterThan(0);
		const initialCalls = loader.mock.calls.length;

		window.scrollTo(0, 0);
		await screen.rerender({ tag: ['e', 'f'.repeat(64)] });
		await new Promise((resolve) => setTimeout(resolve, 150));
		expect(loader.mock.calls.length).toBe(initialCalls);

		host.scrollIntoView();
		await expect.poll(() => loader.mock.calls.length).toBeGreaterThan(initialCalls);
	});
});
