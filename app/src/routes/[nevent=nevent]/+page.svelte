<!-- src/routes/[nevent=nevent]/+page.svelte -->
<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<h1>event</h1>
<p>id: {data.id}</p>
<p>relays: {data.relays.join(', ')}</p>
<p>author: {data.author ?? '-'}</p>
<p>kind: {data.kind ?? '-'}</p>
