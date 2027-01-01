<!-- src/lib/components/list/ListNav.svelte -->
<!-- リスト一覧の表示だけ。切り替え・作成・削除の処理は呼び出し側 -->
<script lang="ts">
	import { Plus, Trash } from '@lucide/svelte';
	import type { Event as NostrEvent } from 'nostr-tools';
	import { t } from '@konemono/svelte5-i18n';
	import ListSummaryCard from '#lib/components/list/ListSummaryCard.svelte';
	import Menu from '#lib/components/ui/Menu.svelte';
	import type { MenuSection } from '#lib/components/ui/menu.ts';

	let {
		lists,
		selectedId,
		showCreate = false,
		onselect,
		oncreate,
		ondelete
	}: {
		lists: { identifier: string; list: NostrEvent }[];
		selectedId?: string;
		// 1つのkindに複数のリストを持てる場合などに、追加ボタンを出す
		showCreate?: boolean;
		onselect: (identifier: string) => void;
		// 未指定の操作は「準備中」として無効表示にする
		oncreate?: () => void;
		ondelete?: (identifier: string) => void;
	} = $props();

	function rowSections(identifier: string): MenuSection[] {
		return [
			{
				items: [
					{
						label: ondelete ? $t('listNav.delete') : $t('listNav.deleteSoon'),
						icon: Trash,
						disabled: !ondelete,
						onclick: () => ondelete?.(identifier)
					}
				]
			}
		];
	}
</script>

{#if showCreate}
	<button
		type="button"
		class="mb-2 flex w-full items-center gap-2 rounded border border-outline-variant p-2 disabled:opacity-50"
		disabled={!oncreate}
		onclick={() => oncreate?.()}
	>
		<Plus size={16} />
		{oncreate ? $t('listNav.create') : $t('listNav.createSoon')}
	</button>
{/if}

<p>{lists.length}件</p>
<ul class="space-y-2">
	{#each lists as { identifier, list } (identifier)}
		<li class="flex items-start gap-1">
			<button
				type="button"
				class="min-w-0 flex-1 text-left"
				aria-pressed={selectedId === list.id}
				onclick={() => onselect(identifier)}
			>
				<ListSummaryCard {list} />
			</button>
			<Menu label={$t('listMenu.title')} sections={rowSections(identifier)} />
		</li>
	{/each}
</ul>
