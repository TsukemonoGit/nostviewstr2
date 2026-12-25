<!-- src/lib/components/list/TagEditPanel.svelte -->
<!-- タグ編集画面。PCでは右パネル、スマホでは下シート。
     中身はタグの種類ごとの項目。レイアウト調整はここ -->
<script lang="ts">
	import type { DraftTag } from '#lib/list/draft.svelte.ts';
	import { TAG_FIELD_LABELS } from '#lib/tags/tagFields.ts';
	import { t } from '@konemono/svelte5-i18n';
	import { onDestroy, onMount } from 'svelte';

	let {
		entry,
		side,
		canMoveToSide,
		onclose,
		onsave,
		ondelete,
		onmovetoside
	}: {
		entry: DraftTag;
		side: 'public' | 'private';
		canMoveToSide: boolean;
		onclose: () => void;
		onsave: (tag: string[]) => void;
		ondelete: () => void;
		onmovetoside: () => void;
	} = $props();


	// 編集用コピー。保存を押すまで下書きには触らない
	let fields = $state<string[]>([]);
	$effect(() => {
		// 定義された項目数まで空欄で埋める。任意の要素は追加できない
		const count = (TAG_FIELD_LABELS[entry.tag[0]]?.length ?? entry.tag.length - 1) + 1;
		fields = Array.from({ length: Math.max(count, entry.tag.length) }, (_, i) => entry.tag[i] ?? '');
	});

	const labels = $derived(TAG_FIELD_LABELS[fields[0]] ?? []);

	let panel = $state<HTMLDivElement>();
	let previous: HTMLElement | null = null;
	onMount(() => {
		previous = document.activeElement as HTMLElement | null;
		panel?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus();
	});
	onDestroy(() => previous?.focus());
</script>

<div
	bind:this={panel}
	class="fixed inset-x-0 bottom-0 z-10 max-h-[70vh] overflow-y-auto rounded-t-xl border bg-white p-4 shadow-lg md:inset-x-auto md:top-0 md:right-0 md:bottom-0 md:max-h-none md:w-80 md:rounded-none dark:border-neutral-700 dark:bg-neutral-900"
	role="dialog"
	aria-label={$t('tagEdit.title')}
>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">{$t('tagEdit.title')}（{entry.tag[0]}）</h2>
		<button type="button" class="rounded border px-2 py-1 text-xs" onclick={onclose}>{$t('tagEdit.close')}</button>
	</div>

	<div class="mt-3 space-y-2">
		{#each fields as field, i (i)}
			<label class="block text-xs">
				{i === 0 ? $t('tagEdit.tagName') : labels[i - 1] ? $t(labels[i - 1]) : $t('tagEdit.element', { index: i })}
				<input
					class="mt-0.5 w-full rounded border px-2 py-1 text-sm dark:border-neutral-700 dark:bg-neutral-800"
					bind:value={fields[i]}
					disabled={i === 0}
				/>
			</label>
		{/each}
	</div>

	{#if !canMoveToSide}
		<p class="mt-3 text-xs text-neutral-500">{$t('tagEdit.moveUnavailable')}</p>
	{/if}
	<div class="mt-4 flex flex-wrap gap-2">
		<button
			type="button"
			class="rounded bg-neutral-900 px-3 py-1 text-sm text-white dark:bg-neutral-100 dark:text-neutral-900"
			onclick={() => onsave(fields)}
		>
			{$t('tagEdit.save')}
		</button>
		<button
			type="button"
			class="rounded border px-3 py-1 text-sm disabled:opacity-40"
			disabled={!canMoveToSide}
			onclick={onmovetoside}
		>
			{side === 'public' ? $t('tagEdit.moveToPrivate') : $t('tagEdit.moveToPublic')}
		</button>
		<button type="button" class="rounded border px-3 py-1 text-sm text-red-600" onclick={ondelete}>
			{$t('tagEdit.delete')}
		</button>
	</div>
</div>
