export function formatCreatedAt(createdAt: number, locale: string): string {
	return new Date(createdAt * 1000).toLocaleString(locale);
}
