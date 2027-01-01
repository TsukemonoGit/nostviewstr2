<!-- src/lib/components/list/CardMenu.svelte -->
<!-- カードの⋯メニューはタグ操作だけ。ユーザー操作はUserSummary側のメニュー -->
<script lang="ts">
	import { parseReplaceableAddress } from 'applesauce-core/helpers';
	import {
		Braces,
		Copy,
		ExternalLink,
		FolderInput,
		Pencil,
		RefreshCw,
		Trash
	} from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import type { MenuSection } from '../ui/menu';
	import Menu from '../ui/Menu.svelte';
	import { toast } from '../ui/toast.svelte.ts';
	import {
		copyNaddr,
		copyNevent,
		copyNpub,
		getOpenInUrl,
		openInClient,
		showRawJson
	} from '#lib/list/cardActions.ts';
	import { canRefetch, refetchEvent } from '#lib/list/refetch.ts';

	let {
		tag,
		onmove,
		ondelete,
		onedit
	}: {
		tag: string[];
		onmove: (returnTo: HTMLElement) => void;
		ondelete: () => void;
		onedit: () => void;
	} = $props();

	type CopyItem = { label: string; run: () => Promise<void> };

	// タグ種別ごとに、意味の分かる形式へ変換してコピーする項目を用意する
	const copyItem = $derived.by<CopyItem | null>(() => {
		const value = tag[1];
		if (!value) return null;
		try {
			if (tag[0] === 'p') {
				return { label: $t('cardMenu.copyNpub'), run: () => copyNpub(value) };
			}
			if (tag[0] === 'e') {
				const relays = tag[2] ? [tag[2]] : undefined;
				return { label: $t('cardMenu.copyNevent'), run: () => copyNevent(value, relays) };
			}
			if (tag[0] === 'a') {
				const pointer = parseReplaceableAddress(value);
				if (!pointer) return null;
				return {
					label: $t('cardMenu.copyNaddr'),
					run: () => copyNaddr(pointer.kind, pointer.pubkey, pointer.identifier)
				};
			}
		} catch {
			// 形式が不正な場合はコピー項目を出さない
			return null;
		}
		return null;
	});

	async function handleCopy(item: CopyItem) {
		try {
			await item.run();
			toast.success($t('cardMenu.copied'), { id: 'card-copy-result', position: 'bottom-center' });
		} catch {
			toast.error($t('cardMenu.copyFailed'), {
				id: 'card-copy-result',
				position: 'bottom-center'
			});
		}
	}

	const sections = $derived<MenuSection[]>([
		{
			items: [
				{ label: $t('cardMenu.edit'), icon: Pencil, onclick: onedit },
				{ label: $t('cardMenu.move'), icon: FolderInput, onclick: onmove },
				{ label: $t('cardMenu.delete'), icon: Trash, onclick: () => ondelete() }
			]
		},
		{
			items: [
				...(canRefetch(tag)
					? [{ label: $t('cardMenu.refetch'), icon: RefreshCw, onclick: () => refetchEvent(tag) }]
					: []),
				...(copyItem
					? [{ label: copyItem.label, icon: Copy, onclick: () => void handleCopy(copyItem) }]
					: []),
				{
					label: $t('cardMenu.openIn'),
					disabled: getOpenInUrl(tag) === null,
					onclick: () => openInClient(tag),
					icon: ExternalLink
				},
				{ label: $t('cardMenu.rawJson'), icon: Braces, onclick: () => showRawJson(tag) }
			]
		}
	]);
</script>

<Menu label={$t('cardMenu.title')} {sections} />
