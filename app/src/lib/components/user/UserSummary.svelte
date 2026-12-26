<!-- src/lib/components/user/UserSummary.svelte -->
<!-- アイコン＋名前＋nip05/npubの行。pubkeyを渡すだけでkind 0を取得して表示する。
     行全体がボタンで、押すとユーザーメニューが開く。
     pタグカード、eタグカードの作者表示、リストヘッダーの作者表示で共通に使う -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getDisplayName, getProfilePicture } from 'applesauce-core/helpers';
	import { nip19 } from 'nostr-tools';
	import { t } from '@konemono/svelte5-i18n';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	// eventLoader登録のため
	import '#lib/nostr/rx-nostr.ts';
	import Menu, { type MenuSection } from '#lib/components/ui/Menu.svelte';

	let {
		pubkey,
		relay,
		children
	}: { pubkey: string; relay?: string; children?: Snippet } = $props();

	// kind 0がEventStoreに無ければeventLoaderがbackwardで取りに行く
	const profile$ = $derived(eventStore.profile({ pubkey, relays: relay ? [relay] : undefined }));
	const npub = $derived(pubkey ? nip19.npubEncode(pubkey) : '');
	const name = $derived(getDisplayName($profile$));
	const picture = $derived(getProfilePicture($profile$));

	// ユーザー操作はここに統一する。カードの⋯はタグ操作だけ
	const sections = $derived<MenuSection[]>([
		{
			items: [
				{ label: $t('cardMenu.viewProfile'), disabled: true, onclick: () => {} },
				{ label: $t('cardMenu.viewLists'), disabled: true, onclick: () => {} },
				{ label: $t('cardMenu.copyNpub'), disabled: true, onclick: () => {} },
				{ label: $t('cardMenu.openIn'), disabled: true, onclick: () => {} },
				{ label: $t('cardMenu.rawJson'), disabled: true, onclick: () => {} }
			]
		}
	]);
</script>

<Menu label={`${$t('cardMenu.author')}: ${name ?? npub}`} {sections}>
	{#snippet trigger()}
		<span class="flex items-center gap-3">
			{#if picture}
				<img src={picture} alt="" class="h-10 w-10 shrink-0 rounded-full object-cover" />
			{:else}
				<span
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant"
				>
					?
				</span>
			{/if}
			<span class="min-w-0 flex-1">
				<span class="block truncate font-semibold">
					{name ?? '（プロフィール未取得）'}
					{@render children?.()}
				</span>
				<span class="block truncate text-xs text-on-surface-variant">
					{$profile$?.nip05 ?? `${npub.slice(0, 16)}…`}
				</span>
			</span>
		</span>
	{/snippet}
</Menu>
