import fs from "node:fs";
import path from "node:path";
import {
	loadDefaultJapaneseParser,
	loadDefaultSimplifiedChineseParser,
	loadDefaultTraditionalChineseParser,
} from "budoux";
import { parse } from "smol-toml";

/**
 * Where a line may break. Apple's sites break by meaning: whole phrases in
 * Japanese, whole words in Chinese, and no lonely last word in English. This
 * finds the places while the page is prerendered, so the texts stay plain.
 * `data/line-breaks.toml` overrules it.
 */

const NBSP = "\u00a0";
/** Joins what it stands between, where a browser would break. */
const JOINER = "\u2060";
/** A place to break inside a name. The component turns it into a `<wbr>`. */
const PLACE = "\u200b";
/** The longest phrase that is put together from smaller ones. */
const LONGEST = 6;

const CJK = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}ー々〇]/u;
/** Never the first on a line. Browsers know most of them, but not all. */
const CLOSING = /^[、。，．！？：；…）」』】》〉”’％%,.!?:;)\]]/u;
const OPENING = /[（「『【《〈“‘([]$/u;
const PUNCTUATION = /[\p{P}\p{S}\s]/gu;

/** One character that belongs to the word before it, or to the one after it. */
const LEANS_BACK = new Set("的了地得着过们吗呢吧啊里上中内外后前时者等区式");
const COUNTERS =
	"年月日号本篇个名点位次届章节页人歳回件つ万倍秒分张条项份种台组层步";

type Language = "zh" | "zh-hant" | "ja";

const languageOf = (locale: string): Language | undefined =>
	locale === "ja"
		? "ja"
		: locale === "zh-hant" || locale === "yue"
			? "zh-hant"
			: locale.startsWith("zh")
				? "zh"
				: undefined;

const parsers = {
	ja: loadDefaultJapaneseParser(),
	zh: loadDefaultSimplifiedChineseParser(),
	"zh-hant": loadDefaultTraditionalChineseParser(),
};
const words = {
	ja: new Intl.Segmenter("ja", { granularity: "word" }),
	zh: new Intl.Segmenter("zh-Hans", { granularity: "word" }),
	"zh-hant": new Intl.Segmenter("zh-Hant", { granularity: "word" }),
};

/** The ends of the parts, counted from the start of the text. */
function endsOf(parts: Iterable<string>) {
	const ends = new Set<number>();
	let end = 0;
	for (const part of parts) {
		end += part.length;
		ends.add(end);
	}
	return ends;
}

const wordEnds = (text: string, language: Language) =>
	endsOf(Array.from(words[language].segment(text), ({ segment }) => segment));

const WISHES = path.join(process.cwd(), "data/line-breaks.toml");
let known = { mtime: 0, lists: {} as Record<string, string[]> };

/** What the owner wants to stay whole. A `|` in it is a place for a break. */
function wishesFor(locale: string) {
	const mtime = fs.statSync(WISHES).mtimeMs;
	if (mtime !== known.mtime) {
		known = {
			mtime,
			lists: parse(fs.readFileSync(WISHES, "utf8")) as Record<string, string[]>,
		};
	}
	return (known.lists[locale] ?? []).map((wish) => {
		const parts = wish.split("|");
		return { text: parts.join(""), ends: endsOf(parts) };
	});
}

function applyWishes(text: string, ends: Set<number>, locale: string) {
	for (const wish of wishesFor(locale)) {
		for (
			let start = text.indexOf(wish.text);
			start >= 0;
			start = text.indexOf(wish.text, start + wish.text.length)
		) {
			for (let i = 1; i < wish.text.length; i++) {
				if (wish.ends.has(i)) ends.add(start + i);
				else ends.delete(start + i);
			}
		}
	}
	return ends;
}

/** The width of a phrase to the eye, in Chinese characters. */
const sizeOf = (text: string) =>
	[...text.replace(PUNCTUATION, "")].reduce(
		(size, character) => size + (CJK.test(character) ? 1 : 0.5),
		0,
	);

/**
 * The places in a Chinese or Japanese text where a line may end, as offsets.
 * `solid` marks characters that belong to a name and are not to be touched.
 */
export function phraseEnds(
	text: string,
	locale: string,
	solid: (index: number) => boolean = () => false,
) {
	const language = languageOf(locale);
	if (!language) return new Set<number>();

	const phrases = endsOf(parsers[language].parse(text));
	const parts = wordEnds(text, language);
	// The Chinese model cuts words now and then, so a dictionary has to agree.
	const ends =
		language === "ja"
			? phrases
			: new Set([...phrases].filter((end) => parts.has(end)));

	if (language === "ja") {
		// A long loan word may break between its parts, but not before a particle.
		let start = 0;
		for (const end of [...phrases].sort((a, b) => a - b)) {
			if (end - start > 10) {
				for (const part of parts) {
					if (
						part > start + 2 &&
						part < end - 2 &&
						/[\p{sc=Han}\p{sc=Katakana}ー]/u.test(text[part - 1]) &&
						/[\p{sc=Han}\p{sc=Katakana}]/u.test(text[part])
					) {
						ends.add(part);
					}
				}
			}
			start = end;
		}
	}

	// What a colon announces may start a line, also when it is a Latin word.
	for (const { index } of text.matchAll(/：/gu)) ends.add(index + 1);

	// A break comes after a space, never before it.
	for (const end of [...ends]) {
		if (text[end] !== " ") continue;
		ends.delete(end);
		ends.add(end + 1);
	}

	const cuts = (from: number, to: number) => text.slice(from, to);
	let sorted = [...ends].sort((a, b) => a - b);
	if (language !== "ja") {
		// Small words lean on their neighbours: 我的, 在听, 用 PyTorch.
		let start = 0;
		for (let i = 0; i < sorted.length - 1; i++) {
			const end = sorted[i];
			const next = sorted[i + 1];
			const word = cuts(start, end).trim();
			const following = cuts(end, next).trim();
			const together = sizeOf(word + following) <= LONGEST;
			const open = !/[、。，！？：；…）]$/u.test(word);
			const back = LEANS_BACK.has([...following][0] ?? "");
			if (
				open &&
				((sizeOf(following) === 1 && back) ||
					(together &&
						(sizeOf(word) === 1 ||
							LEANS_BACK.has(following.replace(PUNCTUATION, "")))))
			) {
				ends.delete(end);
				continue;
			}
			start = end;
		}
		sorted = [...ends].sort((a, b) => a - b);
	}

	for (const end of sorted) {
		if (
			CLOSING.test(text.slice(end)) ||
			OPENING.test(text.slice(0, end)) ||
			(solid(end - 1) && solid(end))
		) {
			ends.delete(end);
		}
	}

	applyWishes(text, ends, locale);

	// The last line has more on it than a character or two.
	sorted = [...ends].sort((a, b) => a - b);
	const [before = 0, last] = sorted.slice(-3, -1);
	if (last && sizeOf(text.slice(last)) < 3 && last - before <= LONGEST) {
		ends.delete(last);
	}
	ends.delete(text.length);
	return ends;
}

/** Holds the spaces that must not end a line: “2027 年”, “Switch 2”. */
export function tieSpaces(text: string, locale: string, isEnd = false) {
	let tied = text
		// A number stays with what it counts or names.
		.replace(new RegExp(`(\\d) (?=[${COUNTERS}])`, "gu"), `$1${NBSP}`)
		.replace(/([前后约近共第超上位率占仅快]) (?=\d)/gu, `$1${NBSP}`)
		.replace(/(\p{Lu}\S*) (?=\d+(?:[^\d\p{L}]|$))/gu, `$1${NBSP}`)
		.replace(/\b(Dr|Prof|Fig|No|Vol|pp|vs)\. /g, `$1.${NBSP}`)
		// One letter does not end a line: “J-pop”.
		.replace(/(?<![\p{L}\p{N}-])(\p{L}-)(?=\p{L})/gu, `$1${JOINER}`);
	if (!languageOf(locale)) {
		// Apple's English never leaves one short word on the last line.
		if (isEnd) tied = tied.replace(/ (\S{1,8})\s*$/u, `${NBSP}$1`);
		tied = tied.replace(/\b([aI]) (?=\S)/g, `$1${NBSP}`);
	}
	for (const { text: wish, ends } of wishesFor(locale)) {
		if (!/[ -]/.test(wish)) continue;
		const held = [...wish]
			.map((character, i) =>
				ends.has(i + 1) || i === wish.length - 1
					? character
					: character === " "
						? NBSP
						: character === "-"
							? character + JOINER
							: character,
			)
			.join("");
		tied = tied.replaceAll(wish, held);
	}
	return tied;
}

/** A name stays on one line. A long one breaks between its parts. */
export function tieName(name: string, locale: string) {
	if (CJK.test(name)) {
		const ends =
			name.length > 11
				? phraseEnds(name, locale)
				: applyWishes(name, new Set(), locale);
		return [...name]
			.map((character, i) =>
				ends.has(i + 1) || character === " "
					? character + PLACE
					: character === "・"
						? character + JOINER
						: character,
			)
			.join("");
	}
	if (name.length <= 22) {
		return name.replaceAll(" - ", ` -${JOINER} `).replaceAll(" ", NBSP);
	}
	return name
		.split(/(?<= [-–—:] ?)(?=\S)/u)
		.map((part) => {
			const [, words, end] = /^([^]*?)(\s*)$/u.exec(part) ?? ["", part, ""];
			return (
				(words.length <= 22
					? words.replaceAll(" ", NBSP)
					: words.replace(/ (\S{1,8})$/u, `${NBSP}$1`)) + end
			);
		})
		.join("");
}

/** A browser breaks here by itself, even between words that are kept whole. */
export const breaksAlone = (before: string, after: string) =>
	/[、。，．！？：；…）」』】》〉”’・]/u.test(before) && !CLOSING.test(after);

export { CJK, JOINER, languageOf, NBSP, sizeOf };
