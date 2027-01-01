<!-- src/lib/components/list/CreateListDialog.svelte -->
<!-- 新しい空のリストを入力して発行するモーダル -->
<script lang="ts">
	import { Dialog } from 'bits-ui';
	import type { Event as NostrEvent } from 'nostr-tools';
	import { t } from '@konemono/svelte5-i18n';
	import { toast } from '#lib/components/ui/toast.svelte.ts';
	import { ListDraft } from '#lib/list/draft.svelte.ts';
	import { publishDraft } from '#lib/list/publish.ts';
	import { checkNewList } from '#lib/list/checkNewList.ts';
	import { eventStore } from '#lib/nostr/eventStore.ts';
	import ListMetaFields from '#lib/components/list/ListMetaFields.svelte';

	let {
		open = $bindable(false),
		kind,
		pubkey,
		existing,
		oncreated
	}: {
		open?: boolean;
		kind: number;
		pubkey: string;
		// 発行済みのidentifier。同じ値で発行すると上書きになるため弾く
		existing: string[];
		oncreated: (identifier: string) => void;
	} = $props();

	// 30000番台だけがidentifierを持つ
	const addressable = $derived(kind >= 30000 && kind < 40000);

	let identifier = $state('');
	let title = $state('');
	let description = $state('');
	let image = $state('');
	let sending = $state(false);

	const duplicated = $derived(existing.includes(addressable ? identifier.trim() : ''));
	const canSubmit = $derived(!sending && !duplicated && (!addressable || identifier.trim() !== ''));

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!canSubmit) return;
		sending = true;

		const targetKind = kind;
		const targetPubkey = pubkey;
		const d = addressable ? identifier.trim() : '';
		const metadata = {
			title: title.trim(),
			description: description.trim(),
			image: image.trim()
		};
		try {
			const checked = await checkNewList(targetKind, targetPubkey, d);
			if (kind !== targetKind || pubkey !== targetPubkey) {
				throw new Error('対象のリストが変更されました。もう一度お試しください');
			}
			if (checked.exists || existing.includes(d)) {
				toast.error($t('createList.duplicated'), {
					id: 'list-create-result',
					position: 'bottom-center'
				});
				return;
			}
			// 空のリストを元にした下書きを作り、通常の書き込みと同じ経路で発行する
			const draft = new ListDraft({
				id: '',
				sig: '',
				kind: targetKind,
				pubkey: targetPubkey,
				content: '',
				created_at: 0,
				tags: d ? [['d', d]] : []
			} satisfies NostrEvent);
			draft.updateMetadata(metadata);
			const result = await publishDraft(draft, { checkedWriteRelays: checked.writeRelays });
			eventStore.add(result.event);
			toast.success($t('publish.done'), { id: 'list-create-result', position: 'bottom-center' });
			identifier = title = description = image = '';
			open = false;
			oncreated(d);
		} catch (error) {
			toast.error($t('unsaved.writeFailed'), {
				id: 'list-create-result',
				position: 'bottom-center',
				description: error instanceof Error ? error.message : undefined
			});
		} finally {
			sending = false;
		}
	}

	const inputClass = 'w-full rounded border border-outline-variant bg-surface p-2';
</script>

<Dialog.Root bind:open>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-40 bg-black/30" />
		<Dialog.Content
			class="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-outline-variant bg-surface p-4 text-on-surface shadow-lg"
		>
			<Dialog.Title class="mb-3 font-semibold">{$t('createList.title')}</Dialog.Title>
			<form class="space-y-3" onsubmit={submit}>
				{#if addressable}
					<label class="block text-sm">
						identifier
						<input class={inputClass} bind:value={identifier} required />
					</label>
				{/if}
				{#if duplicated}
					<p class="text-sm" role="alert">{$t('createList.duplicated')}</p>
				{/if}
				<ListMetaFields bind:title bind:description bind:image variant="create" />
				<div class="flex justify-end gap-2">
					<Dialog.Close class="rounded border border-outline-variant px-3 py-2">
						{$t('createList.cancel')}
					</Dialog.Close>
					<button
						type="submit"
						class="rounded border border-primary px-3 py-2 disabled:opacity-50"
						disabled={!canSubmit}
					>
						{sending ? $t('createList.sending') : $t('createList.submit')}
					</button>
				</div>
			</form>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
