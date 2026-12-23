<!-- src/routes/[naddr=naddr]/+page.svelte -->
<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<h1>address</h1>
<p>pubkey: {data.address.pubkey}</p>
<p>kind: {data.address.kind}</p>
<p>identifier: {data.address.identifier}</p>
<p>relays: {data.address.relays?.join(', ') ?? '-'}</p>