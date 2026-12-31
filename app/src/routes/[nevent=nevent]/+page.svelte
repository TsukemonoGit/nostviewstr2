<!-- src/routes/[nevent=nevent]/+page.svelte -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<div class="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
	<div class="surface-card p-6">
		<h1 class="text-lg font-bold tracking-tight">{$t('event.title')}</h1>
		<dl class="mt-4 space-y-2.5 text-sm">
			<div class="flex gap-3">
				<dt class="w-20 shrink-0 text-on-surface-variant">id</dt>
				<dd class="min-w-0 break-all"><code>{data.id}</code></dd>
			</div>
			{#if data.kind !== undefined}
				<div class="flex gap-3">
					<dt class="w-20 shrink-0 text-on-surface-variant">kind</dt>
					<dd>{data.kind}</dd>
				</div>
			{/if}
			{#if data.author}
				<div class="flex gap-3">
					<dt class="w-20 shrink-0 text-on-surface-variant">{$t('cardMenu.author')}</dt>
					<dd class="min-w-0 break-all"><code>{data.author}</code></dd>
				</div>
			{/if}
			<div class="flex gap-3">
				<dt class="w-20 shrink-0 text-on-surface-variant">relays</dt>
				<dd class="min-w-0 break-all">
					{data.relays.length > 0 ? data.relays.join(', ') : '—'}
				</dd>
			</div>
		</dl>
	</div>
</div>
