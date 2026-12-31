<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { LoaderCircle } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import { onMount } from 'svelte';
	import { testNpub } from '#lib/vitest-examples/constants.ts';

	// デバッグ用：初期ページに来たらテストアカウントのkind 30000ページへ飛ぶ
	onMount(async () => {
		await goto(resolve('/[npub=npub]/[kind=kind]', { npub: testNpub, kind: '30000' }), {
			replaceState: true
		});
	});
</script>

<div class="flex min-h-[60dvh] flex-col items-center justify-center gap-3 text-on-surface-variant">
	<LoaderCircle size={28} class="animate-spin text-primary" aria-hidden="true" />
	<p class="text-sm">{$t('list.redirecting')}</p>
</div>
