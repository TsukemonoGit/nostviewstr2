<!-- src/lib/components/list/ListHeader.svelte -->
<!-- リストのヘッダー表示。レイアウト調整はここ -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { nip19 } from 'nostr-tools';
	import { t } from '@konemono/svelte5-i18n';
	import type { ListDraft } from '#lib/list/draft.svelte.ts';
	import Menu from '#lib/components/ui/Menu.svelte';
	import type { MenuSection } from '#lib/components/ui/menu.ts';
	import { toast } from '#lib/components/ui/toast.svelte.ts';
	import { copyNaddr, shareList } from '#lib/list/cardActions.ts';

	let { draft, tab, onedit }: { draft: ListDraft; tab: 'public' | 'private'; onedit: () => void } =
		$props();

	// 表示中のタブのタグ数。未復号（null）は0件ではなく「？件」にする
	const tagCount = $derived(
		tab === 'public' ? draft.publicTags.length : (draft.privateTags?.length ?? null)
	);

	// 一覧ページは切り替えてもURLが変わらないため、表示中のリストのURLを組み立てる
	function listPermalink(): string {
		const npub = nip19.npubEncode(draft.pubkey);
		const kind = String(draft.kind);
		const path = draft.identifier
			? resolve('/[npub=npub]/[kind=kind]/[identifier=identifier]', {
					npub,
					kind,
					identifier: draft.identifier
				})
			: resolve('/[npub=npub]/[kind=kind]', { npub, kind });
		return new URL(path, globalThis.location.origin).href;
	}

	async function handleShare() {
		try {
			const result = await shareList(listPermalink());
			toast.success($t(result === 'copied' ? 'listMenu.urlCopied' : 'listMenu.shared'), {
				id: 'list-share-result',
				position: 'bottom-center'
			});
		} catch (error) {
			// 共有シートを閉じただけの場合は通知しない
			if (error instanceof DOMException && error.name === 'AbortError') return;
			toast.error($t('listMenu.shareFailed'), {
				id: 'list-share-result',
				position: 'bottom-center'
			});
		}
	}

	async function handleCopyNaddr() {
		try {
			await copyNaddr(draft.kind, draft.pubkey, draft.identifier);
			toast.success($t('cardMenu.copied'), { id: 'list-copy-result', position: 'bottom-center' });
		} catch {
			toast.error($t('cardMenu.copyFailed'), {
				id: 'list-copy-result',
				position: 'bottom-center'
			});
		}
	}

	const sections = $derived<MenuSection[]>([
		{
			items: [
				{ label: $t('listEdit.edit'), onclick: () => onedit() },
				{ label: $t('listMenu.share'), onclick: () => void handleShare() },
				{ label: $t('cardMenu.copyNaddr'), onclick: () => void handleCopyNaddr() }
			]
		}
	]);
</script>

<header class="flex items-start gap-3">
	{#if draft.image}
		<img src={draft.image} alt="" class="h-16 w-16 shrink-0 rounded object-cover" />
	{/if}
	<div class="min-w-0 flex-1">
		<h2 class="truncate text-xl font-bold">
			{draft.title || draft.identifier || `kind ${draft.kind}`}
		</h2>
		{#if draft.description}
			<p class="text-sm text-body">{draft.description}</p>
		{/if}
		<p class="text-xs text-on-surface-variant">
			kind {draft.kind}
			{#if draft.identifier}· identifier: {draft.identifier}{/if}
			·
			{#if tagCount === null}
				<span title={$t('list.tagCountUnknownHint')}>{$t('list.tagCountUnknown')}</span>
				<span class="sr-only">{$t('list.tagCountUnknownHint')}</span>
			{:else}
				<span>{$t('list.tagCount', { count: tagCount })}</span>
			{/if}
		</p>
	</div>
	<Menu label={$t('listMenu.title')} {sections} />
</header>
