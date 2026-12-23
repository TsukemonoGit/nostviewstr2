import { createRxNostr, filterByType, noopVerifier, type RetryConfig, type RxNostr, type AcceptableDefaultRelaysConfig } from "rx-nostr";
import {
    createVerificationServiceClient,
    type VerificationServiceClient,
} from "@rx-nostr/crypto";
import workerUrl from "#lib/worker?worker&url";
import { browser } from "$app/env";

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
            timeout: 600000,
        });
        verificationClient.start();
    }
    return verificationClient.verifier;
}


// https://penpenpng.github.io/rx-nostr/ja/v3/verifier.html#worker-verifier
export function getRxNostr(): RxNostr {
    if (!rxNostr) {
        rxNostr = createRxNostr({
            verifier: getVerifier(),
            connectionStrategy: "aggressive",
            authenticator: "auto",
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