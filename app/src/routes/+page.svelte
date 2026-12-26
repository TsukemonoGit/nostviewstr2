<script lang="ts">
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { testNpub } from '#lib/vitest-examples/constants.ts';

	// デバッグ用：初期ページに来たらこーしゃんのkind 30000ページへ飛ぶ
	onMount(async () => {
		await goto(resolve('/[npub=npub]/[kind=kind]', { npub: testNpub, kind: '30000' }), {
			replaceState: true
		});
	});
</script>

<p>デバッグページへ移動中…</p>
