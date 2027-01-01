<script lang="ts">
	import { NIP19SubType, parseContent, TokenType } from '@konemono/nostr-content-parser';

	let {
		content,
		tags = []
	}: {
		content: string;
		tags?: string[][];
	} = $props();

	const tokens = $derived(parseContent(content, tags));

	function isHttpUrl(value: string): boolean {
		try {
			const url = new URL(value);
			return url.protocol === 'http:' || url.protocol === 'https:';
		} catch {
			return false;
		}
	}
</script>

{#each tokens as token (token.start)}
	{#if token.type === TokenType.URL && isHttpUrl(token.content)}
		<a
			href={token.content}
			target="_blank"
			rel="noopener noreferrer"
			class="text-primary underline-offset-2 hover:underline"
		>
			{token.content}
		</a>
	{:else if token.type === TokenType.NIP19}
		{#if token.metadata.subType === NIP19SubType.NSEC}
			{token.content}
		{:else}
			<a
				href={`/${token.metadata.plainNip19}`}
				class="text-primary underline-offset-2 hover:underline"
			>
				{token.content}
			</a>
		{/if}
	{:else if token.type === TokenType.CUSTOM_EMOJI && isHttpUrl(token.metadata.url)}
		<img
			src={token.metadata.url}
			alt={`:${token.metadata.name}:`}
			title={token.metadata.name}
			loading="lazy"
			referrerpolicy="no-referrer"
			class="inline-block h-[1em] w-[1em] object-contain align-text-bottom"
		/>
	{:else if token.type === TokenType.HASHTAG}
		<span class="text-primary">{token.content}</span>
	{:else}
		{token.content}
	{/if}
{/each}
