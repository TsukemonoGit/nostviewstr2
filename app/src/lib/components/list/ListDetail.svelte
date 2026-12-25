<!-- src/lib/components/list/ListDetail.svelte -->
<script lang="ts">
	import type { Event as NostrEvent } from 'nostr-tools';
	import TagCard from '#lib/components/tags/TagCard.svelte';
	import { ListDraft } from '#lib/list/draft.svelte.ts';

	let { list }: { list: NostrEvent } = $props();

	// 下書き。未保存の変更がある間は、元イベントが更新されても作り直さない
	let draft = $state<ListDraft>();
	$effect(() => {
		if (!draft || (draft.sourceId !== list.id && !draft.dirty)) {
			draft = new ListDraft(list);
		}
	});

	let tab = $state<'public' | 'private'>('public');
	// 移動対象のuid。nullでなければ挿入ラインを表示
	let movingUid = $state<number | null>(null);

	const tags = $derived(
		tab === 'public' ? (draft?.publicTags ?? []) : (draft?.privateTags ?? [])
	);
	// 移動対象が現在のタブに存在するときだけ挿入ラインを出す
	// （下書き作り直し等で対象が消えた場合に、効かないボタンを残さない）
	const moving = $derived(
		movingUid !== null && tags.some((entry) => entry.uid === movingUid) ? movingUid : null
	);
</script>

{#if draft}
	<section>
		<header class="flex items-start gap-3">
			{#if draft.image}
				<img src={draft.image} alt="" class="h-16 w-16 shrink-0 rounded object-cover" />
			{/if}
			<div class="min-w-0">
				<h2 class="truncate text-xl font-bold">
					{draft.title || draft.identifier || `kind ${draft.kind}`}
				</h2>
				{#if draft.description}
					<p class="whitespace-pre-wrap text-sm">{draft.description}</p>
				{/if}
				<p class="text-xs text-neutral-500">
					kind {draft.kind}
					{#if draft.identifier}· identifier: {draft.identifier}{/if}
					· タグ{draft.publicTags.length}件
				</p>
			</div>
		</header>

		<div class="mt-4 flex gap-1" role="tablist">
			<button
				type="button"
				role="tab"
				aria-selected={tab === 'public'}
				class="rounded-t border px-3 py-1 {tab === 'public' ? 'bg-neutral-100 font-bold dark:bg-neutral-800' : ''}"
				onclick={() => { tab = 'public'; movingUid = null; }}
			>
				パブリック
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={tab === 'private'}
				class="rounded-t border px-3 py-1 {tab === 'private' ? 'bg-neutral-100 font-bold dark:bg-neutral-800' : ''}"
				onclick={() => { tab = 'private'; movingUid = null; }}
			>
				🔒 プライベート
			</button>
		</div>

		{#if tab === 'private' && draft.privateTags === null}
			<p class="mt-4 text-sm">プライベートタグがあります。表示するには復号が必要です（未実装）。</p>
		{:else}
			<ul class="mt-2 space-y-2">
				{#each tags as entry, i (entry.uid)}
					{#if moving !== null}
						<li>
							<button
								type="button"
								class="w-full border-t-2 border-dashed border-red-400 py-1 text-xs text-red-500"
								onclick={() => {
									draft?.moveTag(moving, tab, i);
									movingUid = null;
								}}
							>
								ここに差し込む
							</button>
						</li>
					{/if}
					<li class="flex items-start gap-2">
						<input
							type="checkbox"
							class="mt-2"
							checked={draft.selected.has(entry.uid)}
							onchange={() => draft?.toggleSelect(entry.uid)}
							aria-label="選択"
						/>
						<div class="min-w-0 flex-1">
							<TagCard tag={entry.tag} listKind={draft.kind} />
						</div>
						<div class="flex shrink-0 gap-1">
							<button
								type="button"
								class="rounded border px-2 py-1 text-xs"
								onclick={() => (movingUid = movingUid === entry.uid ? null : entry.uid)}
							>
								移動
							</button>
							<button
								type="button"
								class="rounded border px-2 py-1 text-xs"
								onclick={() => { if (movingUid === entry.uid) movingUid = null; draft?.deleteTags([entry.uid]); }}
							>
								削除
							</button>
						</div>
					</li>
				{/each}
				{#if moving !== null}
					<li>
						<button
							type="button"
							class="w-full border-t-2 border-dashed border-red-400 py-1 text-xs text-red-500"
							onclick={() => {
								draft?.moveTag(moving, tab, tags.length);
								movingUid = null;
							}}
						>
							末尾に差し込む
						</button>
					</li>
				{/if}
			</ul>
			{#if tags.length === 0}
				<p class="mt-4 text-sm text-neutral-500">タグがありません。</p>
			{/if}
		{/if}

		{#if draft.selected.size > 0}
			<div class="mt-4 flex items-center gap-2 rounded border p-2 text-sm">
				<span>選択中：{draft.selected.size}件</span>
				<button
					type="button"
					class="rounded border px-2 py-1"
					onclick={() => { if (movingUid !== null && draft?.selected.has(movingUid)) movingUid = null; draft?.deleteTags(draft?.selected ?? []); }}
				>
					一括削除
				</button>
				<button type="button" class="rounded border px-2 py-1" onclick={() => draft?.clearSelection()}>
					選択解除
				</button>
			</div>
		{/if}

		{#if draft.dirty}
			<div class="mt-4 flex items-center gap-2 rounded border p-2 text-sm">
				<span>未保存の変更があります</span>
				<button type="button" class="rounded border px-2 py-1" disabled>書き込み（未実装）</button>
				<button
					type="button"
					class="rounded border px-2 py-1"
					onclick={() => { movingUid = null; draft = new ListDraft(list); }}
				>
					破棄
				</button>
			</div>
		{/if}
	</section>
{/if}
