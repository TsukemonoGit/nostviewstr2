// src/routes/[npub=npub]/[kind=kind]/[identifier=identifier]/+page.ts
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	return { kind: Number(params.kind), identifier: params.identifier };
};
