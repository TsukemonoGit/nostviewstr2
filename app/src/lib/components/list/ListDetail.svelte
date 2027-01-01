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
	import { toast } from '#lib/components/ui/toast.svelte.ts';
	import type { ListDraft } from '#lib/list/draft.svelte.ts';
	import type { RelayPublishResult, RelayPublishStatus } from '#lib/list/publish.ts';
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
	let tagList = $state<{ scrollToUid: (uid: number) => Promise<boolean> }>();

	const dockVisible = $derived(editor.dockVisible);

	// 編集がブロックされたら汎用トーストで知らせる。同じ内容が連続しても
	// editNoticeSerial が進むので再表示（タイマーやり直し）される
	$effect(() => {
		const serial = editor.editNoticeSerial;
		if (serial === 0) return;
		const notice = untrack(() => editor.editNotice);
		if (!notice) return;
		untrack(() => {
			const message =
				notice === 'notLoggedIn' ? $t('editBlocked.notLoggedIn') : $t('editBlocked.notOwner');
			toast.error(message, {
				id: 'list-edit-blocked',
				position: 'bottom-center',
				closeButton: true
			});
		});
	});
	// リレー別結果をトーストの説明文用に1行ずつ整形する
	function relayStatusLabel(status: RelayPublishStatus): string {
		switch (status) {
			case 'ok':
				return $t('publish.relayOk');
			case 'rejected':
				return $t('publish.relayRejected');
			case 'timeout':
				return $t('publish.relayTimeout');
			case 'pending':
				return $t('publish.relayPending');
		}
	}

	function formatRelayResults(relays: RelayPublishResult[]): string {
		return relays
			.map((relay) => {
				const mark = relay.status === 'ok' ? '○' : relay.status === 'rejected' ? '×' : '−';
				const notice = relay.notice ? ` ${relay.notice}` : '';
				return `${mark} ${relay.url} ${relayStatusLabel(relay.status)}${notice}`;
			})
			.join('\n');
	}

	// 書き込みが完了したら結果をトーストで知らせる。
	// 全成功は成功、一部成功は警告、失敗はエラーとして区別する
	$effect(() => {
		const serial = editor.publishOutcomeSerial;
		if (serial === 0) return;
		const outcome = untrack(() => editor.publishOutcome);
		if (!outcome) return;
		untrack(() => {
			const position = 'bottom-center' as const;
			if (outcome.kind === 'success') {
				const ok = outcome.relays.filter((relay) => relay.status === 'ok').length;
				const total = outcome.relays.length;
				const description = formatRelayResults(outcome.relays) || undefined;
				if (ok === total) {
					toast.success($t('publish.done'), {
						id: 'list-publish-result',
						position,
						description,
						closeButton: true
					});
				} else {
					toast.warning($t('publish.partial', { ok, total }), {
						id: 'list-publish-result',
						position,
						description,
						closeButton: true,
						duration: 8000
					});
				}
				return;
			}
			const relayDescription = formatRelayResults(outcome.relays);
			toast.error(outcome.relays.length > 0 ? $t('publish.allFailed') : $t('unsaved.writeFailed'), {
				id: 'list-publish-result',
				position,
				description: [outcome.error, relayDescription].filter(Boolean).join('\n'),
				closeButton: true,
				duration: 8000
			});
		});
	});

	// 未保存の変更があるのに書き込めない状態（ログアウト・別アカウント）になったら知らせる。
	// 書き込める状態に戻ったら案内も閉じる
	let lastBlockedReason: 'notLoggedIn' | 'notOwner' | null = null;
	$effect(() => {
		const reason = editor.draft.dirty ? editor.publishBlockedReason : null;
		if (reason === lastBlockedReason) return;
		lastBlockedReason = reason;
		untrack(() => {
			if (reason === null) {
				toast.dismiss('list-publish-blocked');
				return;
			}
			toast.warning(
				reason === 'notLoggedIn' ? $t('unsaved.loginRequired') : $t('unsaved.notOwner'),
				{
					id: 'list-publish-blocked',
					position: 'bottom-center',
					closeButton: true
				}
			);
		});
	});

	// 非公開タグの復号に失敗したらトーストで知らせる。
	// 再試行の入口はタブ・移動パネル内にも残すため、トーストは自動消去してよい
	$effect(() => {
		const wantsPrivate = editor.tab === 'private' || editor.panel?.kind === 'move';
		if (wantsPrivate && editor.privateState === 'error') {
			untrack(() => {
				toast.error($t('list.privateDecryptFailed'), {
					id: 'list-private-decrypt-error',
					position: 'bottom-center',
					description: editor.privateDecryptError ?? undefined,
					closeButton: true
				});
			});
		} else {
			untrack(() => toast.dismiss('list-private-decrypt-error'));
		}
	});

	// 別のリストへ切り替わったときや画面を離れたとき、前のリスト向けの通知を残さない。
	// editor.draft の差し替え（リスト切り替え・破棄）を監視して閉じる
	$effect(() => {
		const draft = editor.draft;
		return () => {
			void draft;
			toast.dismiss('list-edit-blocked');
			toast.dismiss('list-publish-result');
			toast.dismiss('list-publish-blocked');
			toast.dismiss('list-private-decrypt-error');
		};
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
		if (!rowEls.has(uid) && !(await tagList?.scrollToUid(uid))) return;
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
	<div class="xl:grid xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-start xl:gap-4">
		<div class="min-w-0">
			<ListHeader draft={editor.draft} tab={editor.tab} onedit={() => void editor.openListEdit()} />

			<PublicPrivateTabs
				tab={editor.tab}
				onchange={(next: 'public' | 'private') => editor.changeTab(next)}
			/>

			<ListTagList bind:this={tagList} {editor} {highlightUid} {rowAttachment} />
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
