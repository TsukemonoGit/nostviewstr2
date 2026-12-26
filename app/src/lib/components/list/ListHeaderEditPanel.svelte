<!-- src/lib/components/list/ListHeaderEditPanel.svelte -->
<!-- リスト情報（title/description/image）の編集。保存を押すまで下書きには触らない。
     identifier/kindは表示だけ -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { ListDraft } from '#lib/list/draft.svelte.ts';
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';

	let { draft, onclose }: { draft: ListDraft; onclose: () => void } = $props();

	let title = $state(untrack(() => draft.title));
	let description = $state(untrack(() => draft.description));
	let image = $state(untrack(() => draft.image));

	function apply() {
		draft.updateMetadata({ title, description, image });
		onclose();
	}
</script>

<SidePanel label={$t('listEdit.title')} {onclose}>
	<div class="flex items-center justify-between">
		<h2 class="font-bold">{$t('listEdit.title')}</h2>
		<button
			type="button"
			class="rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
			onclick={onclose}
		>
			{$t('tagEdit.close')}
		</button>
	</div>

	<p class="mt-2 text-xs text-on-surface-variant">
		kind {draft.kind}{#if draft.identifier}· identifier: {draft.identifier}{/if}
	</p>

	<div class="mt-3 space-y-2">
		<label class="block text-xs">
			{$t('listEdit.name')}
			<input
				class="mt-0.5 w-full rounded border border-outline-variant bg-surface px-2 py-1 text-sm text-on-surface"
				bind:value={title}
			/>
		</label>
		<label class="block text-xs">
			{$t('listEdit.description')}
			<textarea
				class="mt-0.5 w-full rounded border border-outline-variant bg-surface px-2 py-1 text-sm text-on-surface"
				rows="4"
				bind:value={description}
			></textarea>
		</label>
		<label class="block text-xs">
			{$t('listEdit.image')}
			<input
				class="mt-0.5 w-full rounded border border-outline-variant bg-surface px-2 py-1 text-sm text-on-surface"
				bind:value={image}
			/>
		</label>
		{#if image}
			<img src={image} alt="" class="h-16 w-16 rounded object-cover" />
		{/if}
	</div>

	<button
		type="button"
		class="mt-3 rounded bg-primary px-3 py-1 text-sm text-on-primary"
		onclick={apply}
	>
		{$t('tagEdit.apply')}
	</button>
	<p class="mt-1 text-xs text-on-surface-variant">{$t('tagEdit.applyNote')}</p>
</SidePanel>
