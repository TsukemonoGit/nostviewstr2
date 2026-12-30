<!-- src/lib/components/ui/SettingsMenu.svelte -->
<!-- アプリ設定。外部ビューアで開くときのURLテンプレートを変更できる -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { Settings } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import Popover from '#lib/components/ui/Popover.svelte';
	import { toast } from '#lib/components/ui/toast.svelte.ts';
	import {
		DEFAULT_OPEN_IN_URL_TEMPLATE,
		isValidOpenInUrlTemplate,
		loadOpenInUrlTemplate,
		saveOpenInUrlTemplate
	} from '#lib/openInSettings.ts';

	let template = $state(DEFAULT_OPEN_IN_URL_TEMPLATE);
	let invalid = $state(false);
	let storageFailed = $state(false);

	onMount(() => {
		template = loadOpenInUrlTemplate();
	});

	function save() {
		if (!isValidOpenInUrlTemplate(template)) {
			invalid = true;
			storageFailed = false;
			return;
		}
		invalid = false;
		storageFailed = !saveOpenInUrlTemplate(template);
		template = template.trim();
		if (storageFailed) {
			// 保存はできなくても現在の画面では新しい設定が有効なので、失敗を明記する
			toast.error($t('settings.storageFailed'), {
				id: 'settings-saved',
				position: 'bottom-center'
			});
			return;
		}
		toast.success($t('settings.saved'), { id: 'settings-saved', position: 'bottom-center' });
	}

	function reset() {
		template = DEFAULT_OPEN_IN_URL_TEMPLATE;
		invalid = false;
		storageFailed = !saveOpenInUrlTemplate(template);
		if (storageFailed) {
			toast.error($t('settings.storageFailed'), {
				id: 'settings-saved',
				position: 'bottom-center'
			});
			return;
		}
		toast.success($t('settings.saved'), { id: 'settings-saved', position: 'bottom-center' });
	}
</script>

<div class="fixed top-3 right-52 z-50">
	<Popover
		label={$t('settings.title')}
		triggerClass="rounded-full border border-outline-variant bg-surface p-1.5 text-on-surface shadow-sm hover:bg-surface-container"
	>
		{#snippet trigger()}
			<Settings size={16} />
		{/snippet}
		<h2 class="font-bold">{$t('settings.title')}</h2>

		<label class="mt-3 block text-xs text-on-surface-variant">
			{$t('settings.openInTemplate')}
			<input
				class="mt-1 w-full rounded border border-outline-variant bg-surface px-2 py-1 text-sm text-on-surface"
				bind:value={template}
				placeholder={DEFAULT_OPEN_IN_URL_TEMPLATE}
				onkeydown={(e) => e.key === 'Enter' && save()}
			/>
		</label>
		<p class="mt-1 text-xs text-on-surface-variant">{$t('settings.openInHint')}</p>
		{#if invalid}
			<p class="mt-1 text-xs text-error">{$t('settings.invalid')}</p>
		{:else if storageFailed}
			<p class="mt-1 text-xs text-error">{$t('settings.storageFailed')}</p>
		{/if}
		<div class="mt-3 flex gap-2">
			<button type="button" class="btn-primary" onclick={save}>{$t('settings.save')}</button>
			<button type="button" class="btn-compact" onclick={reset}>{$t('settings.reset')}</button>
		</div>
	</Popover>
</div>
