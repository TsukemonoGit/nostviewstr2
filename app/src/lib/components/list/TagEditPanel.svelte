<!-- src/lib/components/list/TagEditPanel.svelte -->
<!-- タグ編集画面。PCでは右パネル、スマホでは下シート。
     中身はタグの種類ごとの項目。レイアウト調整はここ -->
<script lang="ts">
	import type { DraftTag } from '#lib/list/draft.svelte.ts';
	import { TAG_FIELD_LABELS } from '#lib/tags/tagFields.ts';
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	let {
		entry,
		onclose,
		onsave
	}: {
		entry: DraftTag;
		onclose: () => void;
		onsave: (tag: string[]) => void;
	} = $props();

	// 編集用コピー。保存を押すまで下書きには触らない
	let fields = $state<string[]>([]);
	$effect(() => {
		// 定義された項目数まで空欄で埋める。任意の要素は追加できない
		const count = (TAG_FIELD_LABELS[entry.tag[0]]?.length ?? entry.tag.length - 1) + 1;
		fields = Array.from(
			{ length: Math.max(count, entry.tag.length) },
			(_, i) => entry.tag[i] ?? ''
		);
	});

	const labels = $derived(TAG_FIELD_LABELS[fields[0]] ?? []);
</script>

<SidePanel label={$t('tagEdit.title')} {onclose}>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">{$t('tagEdit.title')}（{entry.tag[0]}）</h2>
		<button
			type="button"
			class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
			onclick={onclose}
		>
			{$t('tagEdit.close')}
		</button>
	</div>

	<div class="mt-3 space-y-2">
		{#each [...fields.keys()] as i (i)}
			<label class="block text-xs">
				{i === 0
					? $t('tagEdit.tagName')
					: labels[i - 1]
						? $t(labels[i - 1])
						: $t('tagEdit.element', { index: i })}
				<input
					class="mt-0.5 w-full rounded border border-outline-variant bg-surface px-2 py-1 text-sm text-on-surface"
					bind:value={fields[i]}
					disabled={i === 0}
				/>
			</label>
		{/each}
	</div>

	<div class="mt-4 flex flex-wrap gap-2">
		<div class="flex flex-col gap-1">
			<button
				type="button"
				class="rounded bg-primary px-3 py-1 text-sm text-on-primary hover:bg-primary-hover"
				onclick={() => onsave(fields)}
			>
				{$t('tagEdit.apply')}
			</button>
			<!-- 誤解を防ぐための簡潔な注釈 -->
			<span class="text-xs text-on-surface-variant">
				{$t('tagEdit.applyNote')}
			</span>
		</div>
	</div>
</SidePanel>
