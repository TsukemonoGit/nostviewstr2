<!-- src/lib/components/list/ListDetail.svelte -->
<!-- リスト編集画面の組み立て。画面状態は ListEditor、表示は子コンポーネントへ任せる。
     ここには行の DOM 参照・スクロール・フォーカス・ハイライトなど DOM 寄りの処理だけを置く -->
<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import type { Event as NostrEvent } from 'nostr-tools';
	import ListHeader from '#lib/components/list/ListHeader.svelte';
	import PublicPrivateTabs from '#lib/components/list/PublicPrivateTabs.svelte';
	import ListTagList from '#lib/components/list/ListTagList.svelte';
	import ListPanelHost from '#lib/components/list/panels/ListPanelHost.svelte';
	import ListDock from '#lib/components/list/dock/ListDock.svelte';
	import { ListEditor } from '#lib/components/list/listEditor.svelte.ts';
	import type { ListDraft } from '#lib/list/draft.svelte.ts';
	import { t } from '@konemono/svelte5-i18n';

	let { list, ondirtychange }: { list: NostrEvent; ondirtychange?: (dirty: boolean) => void } =
		$props();

	// 初期値だけ渡し、以降の追従は下の $effect（syncSource）で行う
	const editor = new ListEditor(untrack(() => list));

	// 元イベントが差し替わったら下書きを追従させる（未保存の変更がある間は保持）
	$effect(() => {
		editor.syncSource(list);
	});

	$effect(() => {
		const dirty = editor.draft.dirty;
		untrack(() => ondirtychange?.(dirty));
	});

	// 最後の1件を解除したら選択パネルも閉じる
	$effect(() => {
		editor.closeEmptySelectionPanel();
	});

	// プライベートタブか移動パネルを開いたときだけ復号する
	// （公開側だけの編集では復号しない）
	$effect(() => {
		const wantsPrivate = editor.tab === 'private' || editor.panel?.kind === 'move';
		if (wantsPrivate && editor.privateState === 'idle') {
			void editor.decryptPrivate();
		}
	});

	// ログアウト・アカウント切り替え時は、復号済みのタグを画面から外す
	$effect(() => {
		const state = editor.privateState;
		if (state === 'notLoggedIn' || state === 'notOwner') {
			editor.clearDecryptedPrivate();
		}
	});

	// ジャンプ直後の一時ハイライト
	let highlightUid = $state<number | null>(null);
	let highlightTimer: ReturnType<typeof setTimeout> | undefined;
	// 画面下のドックの実高さ。リスト末尾の余白確保に使う
	let dockHeight = $state(0);

	// 行のDOM参照。ジャンプ時のスクロール・フォーカスに使う
	const rowEls = new SvelteMap<number, HTMLElement>();

	const dockVisible = $derived(editor.dockVisible);
	const editNotice = $derived(editor.editNotice);

	// 編集できない案内は数秒で自動的に消す（手動でも閉じられる）
	$effect(() => {
		if (!editNotice) return;
		const timer = setTimeout(() => editor.dismissEditNotice(), 5000);
		return () => clearTimeout(timer);
	});
	const highlightedIndex = $derived(
		highlightUid === null ? -1 : editor.tags.findIndex((entry) => entry.uid === highlightUid)
	);

	$effect(() => {
		return () => clearTimeout(highlightTimer);
	});

	function rowAttachment(uid: number) {
		return (node: HTMLElement) => {
			rowEls.set(uid, node);
			return () => {
				if (rowEls.get(uid) === node) rowEls.delete(uid);
			};
		};
	}

	function clearHighlightTimer() {
		clearTimeout(highlightTimer);
		highlightTimer = undefined;
	}

	// 引数は $effect の依存として読むためだけに使う
	function clearJumpHighlight(_tab: 'public' | 'private', _draft: ListDraft) {
		highlightUid = null;
		clearHighlightTimer();
	}

	// タブ切り替えや下書きの作り直しでジャンプ先の行は変わるため、ハイライトも消す
	$effect(() => {
		clearJumpHighlight(editor.tab, editor.draft);
	});

	// 選択パネルの行からリストの該当位置へ移動する。選択は維持する
	async function jumpTo(uid: number) {
		editor.closePanel();
		// パネルを閉じる時のフォーカス復帰より後に、対象行へフォーカスを移す
		await tick();
		const el = rowEls.get(uid);
		if (!el) return;
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
		el.focus({ preventScroll: true });
		highlightUid = uid;
		clearHighlightTimer();
		highlightTimer = setTimeout(() => {
			highlightUid = null;
		}, 1600);
	}
</script>

<section
	style:padding-bottom={dockVisible ? `${dockHeight + 24}px` : undefined}
	style:--dock-height={dockVisible ? `${dockHeight}px` : '0px'}
>
	{#if editNotice}
		<!-- リストのレイアウトを押し下げないよう、画面固定のトーストとして重ねて表示する。
		     右上のThemeToggle/RelayStatus(top-3)と重ならない高さに置く -->
		<div
			role="alert"
			class="fixed top-14 left-1/2 z-50 flex w-[min(calc(100vw-2rem),28rem)] -translate-x-1/2 items-center justify-between gap-2 rounded border border-error/60 bg-surface px-3 py-2 text-sm text-error shadow-lg"
		>
			<span>
				{editNotice === 'notLoggedIn' ? $t('editBlocked.notLoggedIn') : $t('editBlocked.notOwner')}
			</span>
			<button
				type="button"
				class="shrink-0 rounded border border-outline-variant bg-surface px-2 py-1 text-xs text-on-surface hover:bg-surface-container"
				onclick={() => editor.dismissEditNotice()}
			>
				{$t('common.close')}
			</button>
		</div>
	{/if}
	<div class="xl:grid xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start xl:gap-4">
		<div class="min-w-0">
			<ListHeader draft={editor.draft} tab={editor.tab} onedit={() => void editor.openListEdit()} />

			<PublicPrivateTabs
				tab={editor.tab}
				onchange={(next: 'public' | 'private') => editor.changeTab(next)}
			/>

			<ListTagList {editor} {highlightUid} {rowAttachment} />
		</div>

		<ListPanelHost {editor} onjump={(uid: number) => void jumpTo(uid)} />
	</div>

	<p class="sr-only" aria-live="polite">
		{highlightedIndex >= 0 ? $t('selectionPanel.jumped', { index: highlightedIndex + 1 }) : ''}
	</p>

	{#if dockVisible}
		<ListDock {editor} bind:dockHeight />
	{/if}
</section>
