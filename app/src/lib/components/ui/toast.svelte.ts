// src/lib/components/ui/toast.svelte.ts
// 汎用トーストの状態とタイマー管理。表示は Toast.svelte が担当する。
// 呼び出し側は toast() / toast.info() などを呼ぶだけで、表示位置や消え方はここで管理しない
// （位置は Toaster の prop、個別トーストは options.position で上書きできる）。

import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { cubicIn, cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export type ToastPosition =
	'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface ToastAction {
	label: string;
	onclick: () => void | Promise<void>;
}

export interface ToastOptions {
	// 同じ id を指定すると新しいトーストを増やさず内容を置き換え、表示時間もやり直す
	id?: string;
	// 省略時は info
	tone?: ToastTone;
	description?: string;
	// 自動消去までのms。Infinity または 0 以下で自動消去しない（既定は 4000）
	duration?: number;
	action?: ToastAction;
	// 閉じるボタンを出すか（既定は false。自動消去に任せる）
	closeButton?: boolean;
	// Toaster の position をこのトーストだけ上書きする
	position?: ToastPosition;
}

export interface ToastItem {
	id: string;
	message: string;
	tone: ToastTone;
	description?: string;
	duration: number;
	action?: ToastAction;
	closeButton: boolean;
	position?: ToastPosition;
}

export const DEFAULT_TOAST_DURATION = 4000;

export interface ToastTransitionParams {
	// 画面端からの移動距離（px）。負なら上から、正なら下から
	y?: number;
	// 動きを抑える設定ならスライド・拡大縮小をやめ、短いフェードだけにする
	reduced?: boolean;
}

// 入場: 画面端からスライド＋わずかに拡大＋フェードで視線を引く
export function toastIn(
	_node: Element,
	{ y = 16, reduced = false }: ToastTransitionParams = {}
): TransitionConfig {
	if (reduced) {
		return { duration: 120, easing: cubicOut, css: (t) => `opacity: ${t};` };
	}
	return {
		duration: 320,
		easing: cubicOut,
		css: (t) =>
			`opacity: ${t}; transform: translateY(${((1 - t) * y).toFixed(2)}px) scale(${(0.96 + 0.04 * t).toFixed(4)}); will-change: transform, opacity;`
	};
}

// 退場: 少し縮みながら画面端へ戻ってフェードで消す
export function toastOut(
	_node: Element,
	{ y = 8, reduced = false }: ToastTransitionParams = {}
): TransitionConfig {
	if (reduced) {
		return { duration: 120, easing: cubicOut, css: (t) => `opacity: ${t};` };
	}
	return {
		duration: 200,
		easing: cubicIn,
		css: (t) =>
			`opacity: ${t}; transform: translateY(${((1 - t) * y).toFixed(2)}px) scale(${(0.96 + 0.04 * t).toFixed(4)}); will-change: transform, opacity;`
	};
}

class ToastStore {
	items = $state<ToastItem[]>([]);
}

export const toastStore = new ToastStore();

// タイマーを止めている理由。複数の理由が同時に立つことがある
// （例: ホバー中にフォーカスがあり、マウスだけ外れた）
export type ToastPauseReason = 'hover' | 'focus' | 'queued' | 'hidden';

interface TimerEntry {
	timeout: ReturnType<typeof setTimeout> | null;
	remaining: number;
	startedAt: number;
	pauseReasons: SvelteSet<ToastPauseReason>;
}

const timers = new SvelteMap<string, TimerEntry>();
// タブが非表示の間は、この後に作られるトーストもタイマーを進めない
let pageHidden = false;
let idCounter = 0;

function shouldAutoDismiss(duration: number): boolean {
	return Number.isFinite(duration) && duration > 0;
}

function clearToastTimer(id: string) {
	const entry = timers.get(id);
	if (!entry) return;
	if (entry.timeout !== null) clearTimeout(entry.timeout);
	timers.delete(id);
}

function startToastTimer(id: string, remaining: number) {
	if (!shouldAutoDismiss(remaining)) return;
	const entry: TimerEntry = {
		timeout: null,
		remaining,
		startedAt: Date.now(),
		pauseReasons: new SvelteSet<ToastPauseReason>()
	};
	timers.set(id, entry);
	if (pageHidden) {
		entry.pauseReasons.add('hidden');
		return;
	}
	scheduleTimeout(id, entry);
}

function scheduleTimeout(id: string, entry: TimerEntry) {
	entry.startedAt = Date.now();
	entry.timeout = setTimeout(() => {
		timers.delete(id);
		dismissToast(id);
	}, entry.remaining);
}

// 自動消去のタイマーを止める。残り時間を保持し、すべての理由が解除されたら再開する。
// 同じトーストにホバーとフォーカスが重なっても、片方だけ外れて再開しないよう理由ごとに管理する
export function pauseToast(id: string, reason: ToastPauseReason = 'hover') {
	const entry = timers.get(id);
	if (!entry || entry.pauseReasons.has(reason)) return;
	const wasPaused = entry.pauseReasons.size > 0;
	entry.pauseReasons.add(reason);
	if (wasPaused) return;
	if (entry.timeout !== null) {
		clearTimeout(entry.timeout);
		entry.timeout = null;
	}
	const elapsed = Date.now() - entry.startedAt;
	entry.remaining = Math.max(0, entry.remaining - elapsed);
}

// 指定した理由だけ解除する。他の理由が残っていればタイマーは止めたままにする
export function resumeToast(id: string, reason: ToastPauseReason = 'hover') {
	const entry = timers.get(id);
	if (!entry || !entry.pauseReasons.has(reason)) return;
	entry.pauseReasons.delete(reason);
	if (entry.pauseReasons.size > 0 || entry.timeout !== null) return;
	scheduleTimeout(id, entry);
}

export function pauseAllToasts() {
	pageHidden = true;
	for (const id of timers.keys()) pauseToast(id, 'hidden');
}

export function resumeAllToasts() {
	pageHidden = false;
	for (const id of timers.keys()) resumeToast(id, 'hidden');
}

export function showToast(message: string, options: ToastOptions = {}): string {
	const id = options.id ?? `toast-${++idCounter}`;
	const item: ToastItem = {
		id,
		message,
		tone: options.tone ?? 'info',
		description: options.description,
		duration: options.duration ?? DEFAULT_TOAST_DURATION,
		action: options.action,
		closeButton: options.closeButton ?? false,
		position: options.position
	};

	clearToastTimer(id);
	const index = toastStore.items.findIndex((existing) => existing.id === id);
	if (index >= 0) {
		toastStore.items[index] = item;
	} else {
		toastStore.items.push(item);
	}
	startToastTimer(id, item.duration);
	return id;
}

// id を指定するとその1件だけ、省略するとすべて閉じる
export function dismissToast(id?: string) {
	if (id === undefined) {
		for (const toastId of [...timers.keys()]) clearToastTimer(toastId);
		toastStore.items = [];
		return;
	}
	clearToastTimer(id);
	const index = toastStore.items.findIndex((item) => item.id === id);
	if (index >= 0) toastStore.items.splice(index, 1);
}

// テスト用の全消去
export function clearToasts() {
	dismissToast();
}

type ShowToastWithTone = (message: string, options?: ToastOptions) => string;

type ToastFn = ((message: string, options?: ToastOptions) => string) & {
	info: ShowToastWithTone;
	success: ShowToastWithTone;
	warning: ShowToastWithTone;
	error: ShowToastWithTone;
	dismiss: (id?: string) => void;
};

// toast('...', { tone: 'error' }) でも toast.error('...') でも呼べるようにする
export const toast: ToastFn = Object.assign(
	(message: string, options: ToastOptions = {}) => showToast(message, options),
	{
		info: (message: string, options?: ToastOptions) =>
			showToast(message, { ...options, tone: 'info' }),
		success: (message: string, options?: ToastOptions) =>
			showToast(message, { ...options, tone: 'success' }),
		warning: (message: string, options?: ToastOptions) =>
			showToast(message, { ...options, tone: 'warning' }),
		error: (message: string, options?: ToastOptions) =>
			showToast(message, { ...options, tone: 'error' }),
		dismiss: dismissToast
	}
);
