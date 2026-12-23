<!-- src/routes/[npub=npub]/[kind=kind]/[identifier=identifier]/+page.svelte -->
<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<h1>identifier</h1>
<p>pubkey: {data.pubkey}</p>
<p>relays: {data.relays.join(', ')}</p>
<p>kind: {data.kind}</p>
<p>identifier: {data.identifier}</p>