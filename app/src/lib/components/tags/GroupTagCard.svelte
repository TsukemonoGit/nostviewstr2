<!-- src/lib/components/tags/GroupTagCard.svelte -->
<script lang="ts">
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';
	import { t } from '@konemono/svelte5-i18n';

	let { tag }: { tag: string[] } = $props();

	// groupタグは [groupId, relay, name]（nameは任意）
	const groupId = $derived(tag[1] ?? '');
	const relay = $derived(tag[2] || undefined);
	const name = $derived(tag[3] || undefined);
</script>

<TagCardLayout>
	{#snippet header()}
		<span class="min-w-0 flex-1 truncate font-semibold">
			{name ?? groupId ?? $t('tagField.groupId')}
		</span>
	{/snippet}
	{#if relay}
		<p class="text-xs break-all text-on-surface-variant">{$t('tagField.relay')}: {relay}</p>
	{/if}
	{#snippet detail()}
		<p class="text-xs break-all text-on-surface-variant">
			{$t('tagField.groupId')}: {groupId}
		</p>
		<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
	{/snippet}
</TagCardLayout>
