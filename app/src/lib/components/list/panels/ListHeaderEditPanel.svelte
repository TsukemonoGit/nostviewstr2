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
	import ListMetaFields from '#lib/components/list/ListMetaFields.svelte';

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

	<p class="mt-2 text-xs text-on-surface-variant">
		kind {draft.kind}{#if draft.identifier}· identifier: {draft.identifier}{/if}
	</p>

	<div class="mt-3">
		<ListMetaFields bind:title bind:description bind:image />
	</div>

	<PanelFooter>
		<button type="button" class="btn-primary" onclick={apply}>
			{$t('tagEdit.apply')}
		</button>
		<p class="mt-1 text-xs text-on-surface-variant">{$t('tagEdit.applyNote')}</p>
	</PanelFooter>
</SidePanel>
