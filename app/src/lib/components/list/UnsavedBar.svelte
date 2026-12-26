<!-- src/lib/components/list/UnsavedBar.svelte -->
<!-- 未保存の変更があるときだけ下ドックに出すバー。レイアウト調整はここ -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';

	let { ondiscard }: { ondiscard: () => void } = $props();
</script>

<div
	class="flex flex-wrap items-center gap-2 border-t border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface"
>
	<span class="flex-1">{$t('unsaved.message')}</span>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
		disabled
	>
		{$t('unsaved.write')}
	</button>
	<button
		type="button"
		class="rounded border border-outline-variant bg-surface px-2 py-1 hover:bg-surface-container"
		onclick={ondiscard}
	>
		{$t('unsaved.discard')}
	</button>
</div>
