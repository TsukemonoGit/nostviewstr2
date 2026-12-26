// src/routes/[npub=npub]/[kind=kind]/+page.ts
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	return { kind: Number(params.kind) };
};
