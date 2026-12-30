<!-- src/lib/components/list/CardMenu.svelte -->
<!-- カードの⋯メニューはタグ操作だけ。ユーザー操作はUserSummary側のメニュー -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import type { MenuSection } from '../ui/menu';
	import Menu from '../ui/Menu.svelte';
	import { toast } from '../ui/toast.svelte.ts';
	import {
		copyTagValue,
		getOpenInUrl,
		getTagCopyValue,
		openInClient,
		showRawJson
	} from '#lib/list/cardActions.ts';

	let {
		tag,
		onmove,
		ondelete
	}: {
		tag: string[];
		onmove: (returnTo: HTMLElement) => void;
		ondelete: () => void;
	} = $props();

	async function handleCopy() {
		try {
			await copyTagValue(tag);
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
				{ label: $t('cardMenu.move'), onclick: onmove },
				{ label: $t('cardMenu.delete'), onclick: () => ondelete() }
			]
		},
		{
			items: [
				{
					label: $t('cardMenu.copyValue'),
					disabled: getTagCopyValue(tag) === '',
					onclick: () => void handleCopy()
				},
				{
					label: $t('cardMenu.openIn'),
					disabled: getOpenInUrl(tag) === null,
					onclick: () => openInClient(tag)
				},
				{ label: $t('cardMenu.rawJson'), onclick: () => showRawJson(tag) }
			]
		}
	]);
</script>

<Menu label={$t('cardMenu.title')} {sections} />
