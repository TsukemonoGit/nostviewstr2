<!-- src/lib/components/list/panels/ListHeaderEditPanel.svelte -->
<!-- リスト情報（title/description/image）の編集。保存を押すまで下書きには触らない。
     identifier/kindは表示だけ -->
<script lang="ts">
	import { untrack } from 'svelte';
	import type { ListDraft } from '#lib/list/draft.svelte.ts';
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';
	import PanelFooter from '#lib/components/ui/PanelFooter.svelte';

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
	<PanelHeader title={$t('listEdit.title')} {onclose} />

	<div class="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant">
		<span class="rounded-full bg-surface-container px-2.5 py-0.5 font-medium">
			kind {draft.kind}
		</span>
		{#if draft.identifier}
			<span class="max-w-full truncate rounded-full bg-surface-container px-2.5 py-0.5 font-medium">
				{draft.identifier}
			</span>
		{/if}
	</div>

	<div class="mt-3 space-y-2">
		<label class="block text-xs">
			{$t('listEdit.name')}
			<input class="mt-0.5 field-input" bind:value={title} />
		</label>
		<label class="block text-xs">
			{$t('listEdit.description')}
			<textarea class="mt-0.5 field-input" rows="4" bind:value={description}></textarea>
		</label>
		<label class="block text-xs">
			{$t('listEdit.image')}
			<input class="mt-0.5 field-input" bind:value={image} />
		</label>
		{#if image}
			<img src={image} alt="" class="h-16 w-16 rounded object-cover" />
		{/if}
	</div>

	<PanelFooter>
		<button type="button" class="btn-primary" onclick={apply}>
			{$t('tagEdit.apply')}
		</button>
		<p class="mt-1 text-xs text-on-surface-variant">{$t('tagEdit.applyNote')}</p>
	</PanelFooter>
</SidePanel>
