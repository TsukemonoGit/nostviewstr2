<!-- src/lib/components/ui/Toast.svelte -->
<!-- 汎用トーストの表示先。+layout.svelte に1つ置く。
     位置は position（6種類）、種類は tone（info/success/warning/error）で選べる。
     複数は積み重ね、既定では最大 visibleToasts 件を表示する。
     自動消去はホバー・フォーカス中・タブ非表示中は止める -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { CircleCheck, CircleX, Info, TriangleAlert, X } from '@lucide/svelte';
	import { t } from '@konemono/svelte5-i18n';
	import {
		dismissToast,
		pauseAllToasts,
		pauseToast,
		resumeAllToasts,
		resumeToast,
		toastIn,
		toastOut,
		toastStore,
		type ToastItem,
		type ToastPosition,
		type ToastTone
	} from '#lib/components/ui/toast.svelte.ts';

	let {
		position = 'bottom-right',
		visibleToasts = 3,
		label
	}: {
		// トーストの定位置。個別トーストの options.position が優先される
		position?: ToastPosition;
		// 同時に表示する最大件数。あふれた古いものは新しいものが消えると現れる
		visibleToasts?: number;
		// 通知領域の読み上げラベル。省略時は i18n の toast.region
		label?: string;
	} = $props();

	let reducedMotion = $state(false);

	onMount(() => {
		const media = window.matchMedia('(prefers-reduced-motion: reduce)');
		const syncMedia = () => (reducedMotion = media.matches);
		syncMedia();
		media.addEventListener('change', syncMedia);

		// タブが裏にある間は読めないのでタイマーを止める
		const handleVisibility = () => {
			if (document.hidden) {
				pauseAllToasts();
			} else {
				resumeAllToasts();
			}
		};
		document.addEventListener('visibilitychange', handleVisibility);
		return () => {
			media.removeEventListener('change', syncMedia);
			document.removeEventListener('visibilitychange', handleVisibility);
		};
	});

	function isTop(p: ToastPosition): boolean {
		return p.startsWith('top-');
	}

	const positions: ToastPosition[] = [
		'top-left',
		'top-center',
		'top-right',
		'bottom-left',
		'bottom-center',
		'bottom-right'
	];

	// 最新のトーストが画面端（上下）に来るよう、上側は配列を逆にして表示する。
	// 位置ごとの領域は常に置いておき、消えるときの退場アニメーションが
	// 親要素ごと消えて打ち切られないようにする
	const groups = $derived.by(() => {
		const visible = toastStore.items.slice(-Math.max(0, visibleToasts));
		const map = new SvelteMap<ToastPosition, ToastItem[]>();
		for (const p of positions) map.set(p, []);
		for (const item of visible) {
			const p = item.position ?? position;
			map.get(p)?.push(item);
		}
		for (const p of positions) {
			if (isTop(p)) map.set(p, [...(map.get(p) ?? [])].reverse());
		}
		return map;
	});

	const justifyClass: Record<ToastPosition, string> = {
		'top-left': 'justify-start',
		'top-center': 'justify-start',
		'top-right': 'justify-start',
		'bottom-left': 'justify-end',
		'bottom-center': 'justify-end',
		'bottom-right': 'justify-end'
	};

	const itemsClass: Record<ToastPosition, string> = {
		'top-left': 'items-start',
		'top-center': 'items-center',
		'top-right': 'items-end',
		'bottom-left': 'items-start',
		'bottom-center': 'items-center',
		'bottom-right': 'items-end'
	};

	function toneBorder(tone: ToastTone): string {
		switch (tone) {
			case 'success':
				return 'border-success/60';
			case 'warning':
				return 'border-warning/60';
			case 'error':
				return 'border-error/60';
			default:
				return 'border-outline-variant';
		}
	}

	// visibleToasts を超えて表示待ちになっているトーストは、表示されるまでタイマーを止める
	$effect(() => {
		const visibleIds = toastStore.items.slice(-Math.max(0, visibleToasts)).map((item) => item.id);
		for (const item of toastStore.items) {
			if (visibleIds.includes(item.id)) {
				resumeToast(item.id, 'queued');
			} else {
				pauseToast(item.id, 'queued');
			}
		}
	});

	// 下側のトーストは下から、上側は上から入る（退場は逆方向へ戻る）
	function enterY(p: ToastPosition): number {
		return isTop(p) ? -24 : 24;
	}

	function exitY(p: ToastPosition): number {
		return isTop(p) ? -16 : 16;
	}

	async function runAction(item: ToastItem) {
		if (!item.action) return;
		await item.action.onclick();
		dismissToast(item.id);
	}
</script>

<section
	aria-label={label ?? $t('toast.region')}
	aria-live="polite"
	aria-relevant="additions text"
	class="pointer-events-none fixed inset-0 z-[100]"
>
	{#each positions as groupPosition (groupPosition)}
		<div
			data-toast-position={groupPosition}
			class="pointer-events-none fixed inset-0 flex flex-col gap-3.5 p-4 sm:p-6 {justifyClass[
				groupPosition
			]} {itemsClass[groupPosition]}"
		>
			{#each groups.get(groupPosition) ?? [] as item (item.id)}
				<div
					role={item.tone === 'error' ? 'alert' : 'status'}
					aria-atomic="true"
					in:toastIn={{ y: enterY(groupPosition), reduced: reducedMotion }}
					out:toastOut={{ y: exitY(groupPosition), reduced: reducedMotion }}
					class="pointer-events-auto flex w-full max-w-[356px] items-start gap-2.5 rounded-lg border bg-surface px-3.5 py-3 text-sm text-on-surface shadow-lg {toneBorder(
						item.tone
					)}"
					onmouseenter={() => pauseToast(item.id, 'hover')}
					onmouseleave={() => resumeToast(item.id, 'hover')}
					onfocusin={() => pauseToast(item.id, 'focus')}
					onfocusout={(event) => {
						if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
							resumeToast(item.id, 'focus');
						}
					}}
				>
					{#if item.tone === 'success'}
						<CircleCheck size={18} class="mt-0.5 shrink-0 text-success" aria-hidden="true" />
					{:else if item.tone === 'warning'}
						<TriangleAlert size={18} class="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
					{:else if item.tone === 'error'}
						<CircleX size={18} class="mt-0.5 shrink-0 text-error" aria-hidden="true" />
					{:else}
						<Info size={18} class="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
					{/if}
					<div class="min-w-0 flex-1">
						<p class="break-words">{item.message}</p>
						{#if item.description}
							<p class="mt-0.5 text-xs break-words whitespace-pre-line text-on-surface-variant">
								{item.description}
							</p>
						{/if}
						{#if item.action}
							<button
								type="button"
								class="mt-2 rounded border border-outline-variant bg-surface px-2 py-1 text-xs hover:bg-surface-container"
								onclick={() => void runAction(item)}
							>
								{item.action.label}
							</button>
						{/if}
					</div>
					{#if item.closeButton}
						<button
							type="button"
							class="shrink-0 rounded p-0.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
							aria-label={$t('common.close')}
							onclick={() => dismissToast(item.id)}
						>
							<X size={16} aria-hidden="true" />
						</button>
					{/if}
				</div>
			{/each}
		</div>
	{/each}
</section>
