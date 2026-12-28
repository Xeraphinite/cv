const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
	["year", 365 * 24 * 60],
	["month", 30 * 24 * 60],
	["week", 7 * 24 * 60],
	["day", 24 * 60],
	["hour", 60],
	["minute", 1],
];

/**
 * "5 minutes ago" or "yesterday". In Chinese a number has a space after it, as in
 * the texts of the site. In Japanese it has none, and there is always a number, so
 * that に can follow.
 */
export function agoOf(minutes: number, locale: string) {
	const [unit, length] =
		UNITS.find(([, length]) => minutes >= length) ?? UNITS[UNITS.length - 1];
	const text = new Intl.RelativeTimeFormat(locale, {
		numeric: locale === "ja" ? "always" : "auto",
	}).format(-Math.max(1, Math.round(minutes / length)), unit);
	if (locale === "ja") return text.replace(/\s+/g, "");
	return /^(zh|yue)/.test(locale) ? text.replace(/\s*(\d+)\s*/, "$1 ") : text;
}
