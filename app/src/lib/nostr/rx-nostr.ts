import { createRxNostr, filterByType, noopVerifier, type RxNostr } from "rx-nostr";
import {
  createVerificationServiceClient,
  type VerificationServiceClient,
} from "@rx-nostr/crypto";
import workerUrl from "#lib/worker?worker&url";
import { browser } from "$app/env";
import type { AcceptableDefaultRelaysConfig } from "rx-nostr/src";

let rxNostr: RxNostr | undefined;
let verificationClient: VerificationServiceClient | undefined;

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

export function setDefaultRelays(relays:AcceptableDefaultRelaysConfig){
    getRxNostr().setDefaultRelays(relays)
}