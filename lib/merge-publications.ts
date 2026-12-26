import type { PublicationItem } from "./types/cv";

// Keep translated authors and captions attached to their paper when a new
// publication is inserted. Older locale files still use positional overrides.
export function mergePublications(
	base: PublicationItem[],
	overrides: Partial<PublicationItem>[] = [],
) {
	const byId = new Map(overrides.map((item) => [item.id, item]));
	return base.map((item, index) => {
		const positional = overrides[index];
		const translation =
			(item.id && byId.get(item.id)) ||
			(positional?.id ? undefined : positional);
		return translation ? { ...item, ...translation } : item;
	});
}
