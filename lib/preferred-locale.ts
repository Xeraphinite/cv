import { type Locale, locales } from "@/i18n";

/** Languages whose readers are served best by one of the site's own. */
const readAs: Record<string, Locale> = { yue: "zh", wuu: "zh", nan: "zh" };

const zones: [RegExp, Locale][] = [
	[/^Asia\/(Shanghai|Urumqi|Chongqing|Hong_Kong|Macau|Taipei)$/, "zh"],
	[/^Asia\/Tokyo$/, "ja"],
];

/**
 * The language of the site that suits a visitor: the first one the browser asks
 * for, or the one of the time zone when it asks for none of them.
 */
export function preferredLocale(
	languages: readonly string[],
	timeZone = "",
): Locale | undefined {
	for (const language of languages) {
		const [name] = language.toLowerCase().split("-");
		const found = readAs[name] ?? locales.find((locale) => locale === name);
		if (found) return found;
	}
	return zones.find(([pattern]) => pattern.test(timeZone))?.[1];
}
