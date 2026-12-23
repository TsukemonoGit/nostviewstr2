import { defineParams } from '@sveltejs/kit/params';
import { NPUB, NPROFILE, NOTE, NEVENT, NADDR, KIND } from './lib/nostr/patterns.js';

//一致しないときに undefined を返すようにすると、次の候補ルートを試す
export const params = defineParams({
    npub: (param) => {
        return NPUB.test(param) || NPROFILE.test(param) ? param : undefined;
    },
    nevent: (param) => {
        return NEVENT.test(param) || NOTE.test(param) ? param : undefined;
    },
    naddr: (param) => {
        return NADDR.test(param) ? param : undefined;
    },
    kind: (param) => {
        return KIND.test(param) && Number(param) <= 65535 ? param : undefined;
    },
    identifier: (param) => {
        return param; // 任意の文字列を許可
    }
});