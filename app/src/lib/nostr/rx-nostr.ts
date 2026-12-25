// rx-nostr.ts
import { createRxNostr, filterByType, noopVerifier, type RetryConfig, type RxNostr, type AcceptableDefaultRelaysConfig, type LazyFilter, createRxBackwardReq, createRxForwardReq, nip07Signer, type EventSigner } from "rx-nostr";
import {
    createVerificationServiceClient,
    type VerificationServiceClient,
} from "@rx-nostr/crypto";
import workerUrl from "#lib/worker?worker&url";
import { browser } from "$app/env";
import { eventStore } from "./eventStore";
import { auth } from "./auth.svelte";
import type { Filter, NostrEvent } from "applesauce-core/helpers";

let rxNostr: RxNostr | undefined;
let verificationClient: VerificationServiceClient | undefined;



//死んでるリレーに粘らず、再接続も早めに諦める方向
const retry: RetryConfig = {
    strategy: 'exponential',    // 再接続までの待ち時間を、失敗するたびに倍にしていく方式。
    maxCount: 3,                // 再接続の試行回数をデフォルトの5回から3回に減らしてる
    initialDelay: 1000,         //（初回待ち1秒）はデフォルト通り
    polite: true                // 初回接続で一度も繋がらなかったリレーには再試行しない。デフォルトだと、最初から応答のないリレーにも5回まで粘る
};

function getVerifier() {
    if (!browser) return noopVerifier;
    if (!verificationClient) {
        verificationClient = createVerificationServiceClient({
            worker: new Worker(workerUrl, { type: "module" }),
            timeout: 600000,    // Workerが混んで検証が滞っても、10分は待ってから諦める設定。
        });
        verificationClient.start();
    }
    return verificationClient.verifier;
}


// ログイン待ちは1つだけ共有する。
// AUTHを受けるたびにタイマーを作ると、未ログインのまま閲覧する利用者に
// タイマーが溜まり続けるため。
let loginWait: Promise<void> | undefined;

function waitForLogin(): Promise<void> {
    if (auth.pubkey) return Promise.resolve();
    // チャレンジは接続中有効なので、待ってから署名しても間に合う。
    // 例外を投げるとそのチャレンジは消費され、再送されない可能性がある。
    loginWait ??= new Promise((resolve) => {
        const check = setInterval(() => {
            if (auth.pubkey) {
                clearInterval(check);
                loginWait = undefined;
                resolve();
            }
        }, 200);
    });
    return loginWait;
}

// AUTH専用signer。署名自体はnip07Signer（window.nostr）に任せ、
// ログイン待ちだけを挟む。通常の書き込み用signerとは別。
const authSigner: EventSigner = {
    async signEvent(params) {
        await waitForLogin();
        return nip07Signer().signEvent(params);
    },
    async getPublicKey() {
        await waitForLogin();
        return auth.pubkey!;
    }
};

// https://penpenpng.github.io/rx-nostr/ja/v3/verifier.html#worker-verifier
export function getRxNostr(): RxNostr {
    if (!rxNostr) {
        rxNostr = createRxNostr({
            verifier: getVerifier(),
            connectionStrategy: "aggressive",
            // AUTHチャレンジが来ても、ログインするまで22242を署名しない。
            // "auto"だと接続直後に署名が走り、読み書き前にログインが始まってしまう。
            authenticator: { signer: authSigner },
            retry,
            eoseTimeout: 10000,   //フォワードはEOSEで終わらないから影響しない
        });

        /*  rxNostr.createConnectionStateObservable().subscribe((packet) => {
           untrack(() => {
           //  relayStateMap.set(packet.from, packet.state);
           });
         });

         rxNostr
           .createAllMessageObservable()
           .pipe(filterByType("AUTH"))
           .subscribe((e) => {
             // console.log(e.type, e.from, e.message);
             // if (!authRelay.get().includes(e.from)) {
             //   authRelay.update((v) => [...v, e.from]);
             // }
           }); */
    }
    return rxNostr;
}

export function setDefaultRelays(relays: AcceptableDefaultRelaysConfig) {
    getRxNostr().setDefaultRelays(relays)
}


// backwardフェッチ。reqは発生のたびに作って投げっぱなし。
// 届いたイベントはeventStoreに入るので、結果はstore側の購読で受ける。
// relays省略時はデフォルトリレー宛て。
export function fetchBackward(
    filters: LazyFilter | LazyFilter[],
    relays?: string[],
    onComplete?: () => void,
) {
    const req = createRxBackwardReq();
    getRxNostr()
        .use(req)
        .subscribe({
            next: (packet) => eventStore.add(packet.event, packet.from),
            complete: onComplete,
        });
    req.emit(filters, relays ? { relays } : undefined);
    req.over(); // これ以上emitしない宣言。全リレーのEOSEかタイムアウトで購読が完了する
}


// forward購読。こちらも投げっぱなしで、止めたいときはsubをunsubscribeする。
// 戻り値の{ req, sub }はデータの受け取り用じゃなく、
// 購読を止めたりfilterを上書きしたりするためのもの。
export function subscribeForward(filters: LazyFilter[], relays?: string[]) {
    const req = createRxForwardReq();
    const sub = getRxNostr()
        .use(req, relays ? { on: { relays } } : undefined)
        .subscribe((packet) => {
            eventStore.add(packet.event, packet.from);
        });
    req.emit(filters);
    return { req, sub };
}


// timeline購読。リレーへのforward購読と、storeのtimeline購読をまとめたもの。
// eventLoaderはtimelineには効かないので、購読の開始は明示的にここでやる。
// eventsは新しい順に並んだリストで、変化のたびに呼ばれる。
// 戻り値は停止用関数で、リレー購読とstore購読の両方を止める。
export function subscribeTimeline(
    filters: Filter[],
    onEvents: (events: NostrEvent[]) => void,
    relays?: string[],
) {
    const { sub } = subscribeForward(filters, relays);
    const timelineSub = eventStore.timeline(filters).subscribe(onEvents);
    return () => {
        timelineSub.unsubscribe();
        sub.unsubscribe();
    };
}


// eventStoreに無いものを自動で取りに行く仕組み。
// 効くのは「最終的に1つ」を取るものだけ。
//   event(id) / replaceable(kind, pubkey) / profile(pubkey) /
//   contacts(pubkey) / mailboxes(pubkey) など
// 購読した時点でstoreに無ければ、pointer（何が無かったか）を受け取って呼ばれる。
// getReplaceableみたいな同期取得では呼ばれない。
// 取得中の重複防止のため、loadingに入れて完了したら消す。
// 取れなかった場合は次に購読されたときにまた取りに行く。
const loading = new Set<string>();

eventStore.eventLoader = (pointer) => {
    const key =
        "id" in pointer
            ? pointer.id
            : `${pointer.kind}:${pointer.pubkey}:${pointer.identifier ?? ""}`;
    if (loading.has(key)) return Promise.resolve(undefined);
    loading.add(key);
    const done = () => loading.delete(key);

    const filter: LazyFilter =
        "id" in pointer
            ? { ids: [pointer.id] }
            : {
                kinds: [pointer.kind],
                authors: [pointer.pubkey],
                ...(pointer.identifier ? { "#d": [pointer.identifier] } : {}),
            };

    // 宛先リレー。hintがあればそれ、それ以外はデフォルトリレー
    const relays =
        pointer.relays?.length
            ? pointer.relays
                : undefined;

    fetchBackward(filter, relays, done);

    // 実際のイベントはfetchBackwardの購読経由でstoreに入って購読側に流れるので、
    // loaderの戻り値で返す必要はない
    return Promise.resolve(undefined);
};


// kind 10002を購読して、取得できたらdefault relaysを更新する。
// replaceable()はその時点で知っている最新版だけ流れてくるので、
// 古い版が後から届いても、こちらでcreated_atを比べる必要はない。
export function watchRelayList(pubkey: string, relays: string[]) {
    console.debug("[kind10002] watch開始", { pubkey, hintRelays: relays });

    const sub = eventStore
        .replaceable({ kind: 10002, pubkey, relays })
        .subscribe((event) => {
            if (!event) {
                console.debug("[kind10002] eventなし", { pubkey });
                return;
            }

            console.debug("[kind10002] event取得", {
                pubkey,
                id: event.id,
                created_at: event.created_at,
                tags: event.tags,
            });

            setDefaultRelays(event.tags);

            console.debug(
                "[kind10002] default relays更新",
                getRxNostr().getDefaultRelays(),
            );
        });

    return () => {
        console.debug("[kind10002] watch終了", { pubkey });
        sub.unsubscribe();
    };
}