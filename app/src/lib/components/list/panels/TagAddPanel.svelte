<!-- src/lib/components/list/panels/TagAddPanel.svelte -->
<!-- タグ追加画面。PCでは右パネル、スマホでは下シート。
     種類を選び、種類ごとの項目を入力して下書きの末尾へ追加する -->
<script lang="ts">
	import { t } from '@konemono/svelte5-i18n';
	import SidePanel from '#lib/components/ui/SidePanel.svelte';
	import PanelHeader from '#lib/components/ui/PanelHeader.svelte';
	import PanelFooter from '#lib/components/ui/PanelFooter.svelte';
	import {
		TAG_ADD_TYPES,
		TAG_ADD_FIELDS,
		tagAddFieldLabel,
		parseTagInput,
		isDuplicateTag,
		type TagAddType,
		type TagAddError
	} from '#lib/tags/tagAdd.ts';

	let {
		existingTags,
		onclose,
		onadd
	}: {
		// 重複チェックに使う。表示中のタブ（公開/非公開）のタグ
		existingTags: string[][];
		onclose: () => void;
		onadd: (tag: string[]) => void;
	} = $props();

	let type = $state<TagAddType>('p');
	let values = $state<string[]>(TAG_ADD_FIELDS.p.map(() => ''));
	let error = $state<TagAddError | 'duplicate' | null>(null);

	const fields = $derived(TAG_ADD_FIELDS[type]);
	const labels = $derived(fields.map((_, index) => tagAddFieldLabel(type, index)));

	function currentType(value: string): TagAddType {
		return TAG_ADD_TYPES.find((candidate) => candidate === value) ?? 'p';
	}

	function selectType(next: TagAddType) {
		type = next;
		// 種類が変わると項目の意味が変わるので、入力値とエラーは持ち越さない
		values = TAG_ADD_FIELDS[next].map(() => '');
		error = null;
	}

	function submit() {
		const result = parseTagInput(type, values);
		if ('error' in result) {
			error = result.error;
			return;
		}
		if (isDuplicateTag(existingTags, result.tag)) {
			error = 'duplicate';
			return;
		}
		error = null;
		onadd(result.tag);
	}
</script>

<SidePanel label={$t('tagAdd.title')} {onclose}>
	<PanelHeader title={$t('tagAdd.title')} {onclose} />

	<label class="mt-3 block text-xs">
		{$t('tagAdd.type')}
		<select
			class="mt-0.5 field-input"
			aria-label={$t('tagAdd.type')}
			value={type}
			onchange={(event) => selectType(currentType(event.currentTarget.value))}
		>
			{#each TAG_ADD_TYPES as option (option)}
				<option value={option}>{$t(`tagAdd.types.${option}`)}</option>
			{/each}
		</select>
	</label>

	<div class="mt-3 space-y-2">
		{#each fields as field, i (i)}
			<label class="block text-xs">
				{labels[i] ? $t(labels[i]) : $t('tagEdit.element', { index: i + 1 })}
				{#if field.optional}<span class="text-on-surface-variant">
						({$t('tagAdd.optional')})
					</span>{/if}
				{#if field.choices}
					<select class="mt-0.5 field-input" bind:value={values[i]}>
						{#each field.choices as choice (choice)}
							<option value={choice}>{choice || $t('tagAdd.none')}</option>
						{/each}
					</select>
				{:else}
					<input
						class="mt-0.5 field-input"
						bind:value={values[i]}
						placeholder={field.placeholder}
					/>
				{/if}
			</label>
		{/each}
	</div>

	{#if error}
		<p class="mt-2 text-sm text-error" role="alert">{$t(`tagAdd.errors.${error}`)}</p>
	{/if}

	<PanelFooter>
		<div class="flex flex-col items-start gap-1">
			<button type="button" class="btn-primary" onclick={submit}>
				{$t('tagAdd.add')}
			</button>
			<span class="text-xs text-on-surface-variant">{$t('tagAdd.addNote')}</span>
		</div>
	</PanelFooter>
</SidePanel>
