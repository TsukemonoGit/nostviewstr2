<!-- src/lib/components/tags/ServerTagCard.svelte -->
<script lang="ts">
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';

	let { tag }: { tag: string[] } = $props();

	const serverUrl = $derived(tag[1] ?? '');
</script>

<TagCardLayout>
	{#snippet header()}
		{#if serverUrl && /^https?:\/\//.test(serverUrl)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- 外部URLはresolve対象外 -->
			<a
				href={serverUrl}
				target="_blank"
				rel="external noreferrer"
				class="min-w-0 flex-1 truncate text-primary underline"
			>
				{serverUrl}
			</a>
		{:else}
			<span class="min-w-0 flex-1 truncate">{serverUrl}</span>
		{/if}
	{/snippet}
	{#snippet detail()}
		<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
	{/snippet}
</TagCardLayout>
