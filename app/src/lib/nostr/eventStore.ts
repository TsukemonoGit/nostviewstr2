// eventStore.ts
import { EventStore } from 'applesauce-core';

// eventStoreは手元にあるリレーみたいなもの。
// 入れる側は届いたイベントを1個ずつaddするだけでよくて、
// filterに合うものを集めてリストにするのはstore側の仕事。
//   eventStore.timeline(filters) … 合うイベントのリスト全体が変化のたびに流れてくる
//   eventStore.filters(filters)  … 合うイベントが1個ずつ流れてくる
// 「最終的に1つ」を取るもの（event / replaceable / profile / contacts / mailboxes）は、
// 購読した時点でstoreに無ければeventLoaderが呼ばれて自動で取りに行く。
// eventLoaderの登録はrx-nostr.ts側でやっている。
export const eventStore = new EventStore();
