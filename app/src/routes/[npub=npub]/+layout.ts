// [npub=npub]/+layout.ts
/* Universal loadとServer load

ここが一番大事な区別。

+page.ts / +layout.ts の universal load は、サーバーとブラウザの両方で実行されうる。
+page.server.ts / +layout.server.ts の server load は、サーバーでしか実行されない。 

使い分けの目安はこう。

- DB、ファイルシステム、秘密の環境変数、cookie、locals などに触るなら server load

- 公開APIを fetch するだけ、またはクラスインスタンスやコンポーネントコンストラクタなどシリアライズできないものを返したいなら universal load

server loadの戻り値はネットワーク越しに送る必要があるため、devalueでシリアライズできる形でなければならない。JSONで表せるものに加えて、BigInt、Date、Map、Set、RegExp、循環参照なども扱える。Promiseを含めることもでき、その場合はストリーミングされる。

両方を置いた場合はserver loadが先に実行され、その戻り値はページへ直接渡らず、universal loadの引数の data として渡る。つまり、universal load側で必要な値を明示的に引き継いで返さないと、ページからは見えない。

*/

// src/routes/[npub=npub]/+page.ts
import { error } from '@sveltejs/kit';
import { nip19 } from 'nostr-tools';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = ({ params }) => {
	try {
		const decoded = nip19.decode(params.npub);
		if (decoded.type === 'npub') {
			return { pubkey: decoded.data, relays: [] as string[] };
		}
		if (decoded.type === 'nprofile') {
			return { pubkey: decoded.data.pubkey, relays: decoded.data.relays ?? [] };
		}
	} catch {
		// デコード失敗（チェックサム不正など）
	}
	error(404, 'Invalid npub / nprofile');
};
