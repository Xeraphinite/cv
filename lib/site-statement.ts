import statementDefault from "@/data/statement.md";
import statementJa from "@/data/statement.ja.md";
import statementZh from "@/data/statement.zh.md";
import { defaultLocale, type Locale, locales } from "@/i18n";

const statements: Record<Locale, string> = {
	en: statementDefault,
	zh: statementZh,
	ja: statementJa,
};

export interface SiteStatementSection {
	title: string;
	/** What comes before the first heading. */
	intro: string;
	/** What comes after a line `---` in the intro: credits, in small print. */
	finePrint: string;
	entries: { title: string; content: string }[];
	/** The last entry of a section with entries says when it was written. */
	details: string;
}

const DATE = /\p{L}+ \d{1,2}, \d{4}|\d{4} ?年 ?\d{1,2} ?月 ?\d{1,2} ?日/gu;

/** The margin is narrow. Each date gets its own lines and is never broken. */
function keepDates(text: string) {
	return text
		.replace(DATE, (date) =>
			date.replaceAll(" ", "\u00a0").replace(/[年月]/g, "$&\u2060"),
		)
		.replace(/(。|\. )(?=.)/, "$1\n\n");
}

/** Splits at each heading, whose text becomes the title. */
function splitAt(heading: RegExp, text: string) {
	return text.split(heading).map((part) => {
		const [title, ...lines] = part.split("\n");
		return { title: title.trim(), content: lines.join("\n").trim() };
	});
}

function normalizeLocale(locale?: string): Locale {
	if (locale && locales.includes(locale as Locale)) {
		return locale as Locale;
	}

	return defaultLocale;
}

export function getSiteStatement(locale?: string): string {
	return statements[normalizeLocale(locale)];
}

export function getSiteStatementSections(
	locale?: string,
): SiteStatementSection[] {
	const text = getSiteStatement(locale).replaceAll("\r\n", "\n").trim();
	return splitAt(/^## /m, text)
		.slice(1)
		.map(({ title, content }) => {
			const [intro, ...rest] = content.split(/^(?=### )/m);
			const [lead, finePrint = ""] = intro.split(/^---$/m);
			const entries = splitAt(/^### /m, rest.join("")).slice(1);
			return {
				title,
				intro: lead.trim(),
				finePrint: finePrint.trim(),
				entries: entries.slice(0, -1),
				details: keepDates(entries.at(-1)?.content ?? ""),
			};
		});
}

export function createMarkdownResponse(body: string) {
	return new Response(body, {
		headers: {
			"content-type": "text/markdown; charset=utf-8",
		},
	});
}
