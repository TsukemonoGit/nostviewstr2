<!-- src/routes/[npub=npub]/+page.svelte -->
<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<h1>profile</h1>
<p>pubkey: {data.pubkey}</p>
<p>relays: {data.relays.join(', ')}</p>
