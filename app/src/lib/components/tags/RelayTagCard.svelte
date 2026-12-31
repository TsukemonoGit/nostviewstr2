<!-- src/lib/components/tags/RelayTagCard.svelte -->
<script lang="ts">
	import TagCardLayout from '#lib/components/tags/TagCardLayout.svelte';
	import { Nip11Registry } from 'rx-nostr';
	import { normalizeURL } from 'nostr-tools/utils';

	type RelayInfo = Awaited<ReturnType<typeof Nip11Registry.getOrFetch>>;

	let { tag }: { tag: string[] } = $props();

	const rawUrl = $derived(tag[1] ?? '');
	// 不正なURLでもカード自体は消さず、rawタグ表示にフォールバックする
	const relayUrl = $derived.by(() => {
		if (!rawUrl) return '';
		try {
			return normalizeURL(rawUrl);
		} catch {
			return '';
		}
	});
	const httpsUrl = $derived(
		relayUrl.startsWith('wss://')
			? relayUrl.replace(/^wss:/, 'https:')
			: relayUrl.replace(/^ws:/, 'http:')
	);

	// rタグは [url, 'read'|'write'] で読み書き属性を表す（省略時は両方）
	const rwBadge = $derived.by(() => {
		if (tag[0] !== 'r') return undefined;
		if (tag.length <= 2) return 'RW';
		return tag[2] === 'read' ? 'R' : 'W';
	});

	// undefined=取得中, null=取得失敗
	let info = $state<RelayInfo | null | undefined>(undefined);
	// URLごとに画像読み込み失敗を記録する（別URLのカードへ失敗状態を引き継がない）
	let failedIconUrl = $state('');

	$effect(() => {
		const url = relayUrl;
		if (!url) {
			info = null;
			return;
		}
		let stale = false;
		const cached = Nip11Registry.get(url);
		if (cached) {
			info = cached;
			return;
		}
		info = undefined;
		Nip11Registry.getOrFetch(url)
			.then((value) => {
				if (!stale) info = value;
			})
			.catch(() => {
				if (!stale) info = null;
			});
		// URLが変わった後に古い応答が届いても反映しない
		return () => {
			stale = true;
		};
	});

	const iconSrc = $derived(info?.icon || (httpsUrl ? `${httpsUrl}favicon.ico` : ''));
	const showFallbackIcon = $derived(!iconSrc || failedIconUrl === iconSrc);
	const displayName = $derived(info?.name || rawUrl);

	function limitationText(value: number | undefined): string {
		return value === undefined ? '' : new Intl.NumberFormat().format(value);
	}
</script>

<TagCardLayout>
	{#snippet header()}
		{#if info?.icon && failedIconUrl !== info.icon}
			<img
				src={info.icon}
				alt=""
				class="h-10 w-10 shrink-0 rounded-full object-cover"
				onerror={() => (failedIconUrl = info?.icon ?? '')}
			/>
		{:else if !showFallbackIcon && httpsUrl}
			<img
				src={iconSrc}
				alt=""
				class="h-10 w-10 shrink-0 rounded-full object-cover"
				onerror={() => (failedIconUrl = iconSrc)}
			/>
		{:else}
			<span
				class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant"
			>
				{displayName.charAt(0) || '?'}
			</span>
		{/if}
		<span class="min-w-0 flex-1">
			<span class="flex items-center gap-1">
				<span class="truncate font-semibold">{displayName}</span>
				{#if rwBadge}
					<span
						class="shrink-0 rounded border border-outline-variant px-1 text-xs text-on-surface-variant"
					>
						{rwBadge}
					</span>
				{/if}
			</span>
			<!-- 名前が取れていないときは上の行にURLを出しているので重複させない -->
			{#if relayUrl && info?.name}
				<span class="block truncate text-xs text-on-surface-variant">{rawUrl}</span>
			{/if}
		</span>
	{/snippet}

	{#if info}
		{#if info.description}
			<p class="text-on-surface-variant">{info.description}</p>
		{/if}
		{#if info.supported_nips?.length}
			<p class="mt-1 flex flex-wrap gap-x-2 text-xs text-on-surface-variant">
				<span>NIPs:</span>
				{#each info.supported_nips as nip (nip)}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- 外部URLはresolve対象外 -->
					<a
						href={`https://github.com/nostr-protocol/nips/blob/master/${nip.toString().padStart(2, '0')}.md`}
						target="_blank"
						rel="external noreferrer"
						class="text-primary underline"
					>
						{nip}
					</a>
				{/each}
			</p>
		{/if}
		{#if info.limitation?.max_content_length !== undefined}
			<p class="mt-1 text-xs text-on-surface-variant">
				Max content length: {limitationText(info.limitation.max_content_length)}
			</p>
		{/if}
		{#if info.limitation?.max_event_tags !== undefined}
			<p class="mt-1 text-xs text-on-surface-variant">
				Max event tags: {limitationText(info.limitation.max_event_tags)}
			</p>
		{/if}
	{:else if info === undefined && relayUrl}
		<p class="text-xs text-on-surface-variant">…</p>
	{/if}

	{#snippet detail()}
		{#if relayUrl && httpsUrl}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- 外部URLはresolve対象外 -->
			<a
				href={httpsUrl}
				target="_blank"
				rel="external noreferrer"
				class="break-all text-primary underline"
			>
				{httpsUrl}
			</a>
		{/if}
		<p class="text-xs break-all text-on-surface-variant"><code>{tag.join(' / ')}</code></p>
	{/snippet}
</TagCardLayout>
