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
	import Menu from '#lib/components/ui/Menu.svelte';
	import type { MenuSection } from '#lib/components/ui/menu.ts';
	import type { TagMenuAction } from '#lib/components/list/tagMenuAction.ts';
	import { toast } from '#lib/components/ui/toast.svelte.ts';
	import { copyNpub, getOpenInUrl, openInClient } from '#lib/list/cardActions.ts';
	import { refetchEvent } from '#lib/list/refetch.ts';

	async function handleCopyNpub() {
		try {
			await copyNpub(pubkey);
			toast.success($t('cardMenu.copied'), { id: 'card-copy-result', position: 'bottom-center' });
		} catch {
			toast.error($t('cardMenu.copyFailed'), {
				id: 'card-copy-result',
				position: 'bottom-center'
			});
		}
	}

	let {
		pubkey,
		relay,
		children,
		onmenuaction
	}: {
		pubkey: string;
		relay?: string;
		children?: Snippet;
		onmenuaction?: (action: TagMenuAction, returnTo: HTMLElement | null) => void;
	} = $props();

	const relays = $derived(relay ? [relay] : undefined);
	// kind 0がEventStoreに無ければeventLoaderがbackwardで取りに行く
	const profile$ = $derived(eventStore.profile({ pubkey, relays }));
	// 生JSON表示用のkind 0イベント
	const profileEvent$ = $derived(eventStore.replaceable({ kind: 0, pubkey, relays }));
	const npub = $derived(pubkey ? nip19.npubEncode(pubkey) : '');
	const name = $derived(getDisplayName($profile$));
	const picture = $derived(getProfilePicture($profile$));

	// ユーザー操作はここに統一する。カードの⋯はタグ操作だけ
	const sections = $derived<MenuSection[]>([
		{
			items: [
				{
					label: $t('cardMenu.viewProfile'),
					disabled: !onmenuaction || !$profile$,
					onclick: (returnTo: HTMLElement) => {
						if ($profile$)
							onmenuaction?.({ kind: 'profile', profile: $profile$, pubkey: npub }, returnTo);
					}
				},
				{
					label: $t('cardMenu.viewLists'),
					disabled: !onmenuaction,
					onclick: (returnTo: HTMLElement) =>
						onmenuaction?.({ kind: 'userLists', pubkey }, returnTo)
				},
				{
					label: $t('cardMenu.refetchProfile'),
					onclick: () => refetchEvent(['p', pubkey, relay ?? ''])
				},
				{
					label: $t('cardMenu.copyNpub'),
					disabled: !npub,
					onclick: () => void handleCopyNpub()
				},
				{
					label: $t('cardMenu.openIn'),
					disabled: getOpenInUrl(['p', pubkey]) === null,
					onclick: () => openInClient(['p', pubkey])
				},
				{
					label: $t('cardMenu.rawJson'),
					disabled: !onmenuaction || !$profileEvent$,
					onclick: (returnTo: HTMLElement) => {
						if ($profileEvent$) onmenuaction?.({ kind: 'json', event: $profileEvent$ }, returnTo);
					}
				}
			]
		}
	]);
</script>

<Menu label={`${$t('cardMenu.author')}: ${name ?? npub}`} {sections}>
	{#snippet trigger()}
		<span class="flex items-center gap-3">
			{#if $profile$}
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
						{name}
						{@render children?.()}
					</span>
					{#if $profile$?.nip05}
						<span class="block truncate text-xs text-on-surface-variant">
							{$profile$?.nip05}
						</span>
					{/if}
				</span>
			{:else}
				<span class="block truncate text-sm text-neutral-500">
					{$t('tagCard.eventNotFound')}
					{npub}
				</span>
			{/if}
		</span>
	{/snippet}
</Menu>
