<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';

	let {
		title = $bindable(),
		description = $bindable(),
		image = $bindable(),
		variant = 'edit'
	}: {
		title: string;
		description: string;
		image: string;
		variant?: 'create' | 'edit';
	} = $props();

	const labelClass = $derived(variant === 'create' ? 'block text-sm' : 'block text-xs');
	const inputClass = $derived(
		variant === 'create'
			? 'w-full rounded border border-outline-variant bg-surface p-2'
			: 'mt-0.5 w-full rounded border border-outline-variant bg-surface px-2 py-1 text-sm text-on-surface'
	);
</script>

<div class={variant === 'create' ? 'space-y-3' : 'space-y-2'}>
	<label class={labelClass}>
		{$t('listEdit.name')}
		<input class={inputClass} bind:value={title} />
	</label>
	<label class={labelClass}>
		{$t('listEdit.description')}
		<textarea class={inputClass} rows={variant === 'create' ? 3 : 4} bind:value={description}
		></textarea>
	</label>
	<label class={labelClass}>
		{$t('listEdit.image')}
		<input class={inputClass} type={variant === 'create' ? 'url' : 'text'} bind:value={image} />
	</label>
	{#if image}
		<img src={image} alt="" class="h-16 w-16 rounded object-cover" />
	{/if}
</div>
