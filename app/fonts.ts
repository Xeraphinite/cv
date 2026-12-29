import type { CSSProperties } from "react";
import localFont from "next/font/local";
import { firstSans, firstSong, japaneseGap } from "./fonts/first.generated";
import { japaneseFaces, japaneseFirst } from "./fonts/japanese.generated";
import { latinFaces, latinFirst } from "./fonts/latin.generated";

/**
 * Spectral and IBM Plex Sans, for every language. The files are in the repository
 * (`pnpm fonts:latin`), so a build never waits for Google. Until they are there,
 * the text stands in a face of the computer that is made just as wide and high.
 */
export const latin = {
	first: latinFirst,
	css: [
		latinFaces,
		'@font-face{font-family:"Spectral Fallback";src:local("Times New Roman");ascent-override:96.46%;descent-override:42.17%;line-gap-override:0%;size-adjust:109.78%}',
		'@font-face{font-family:"IBM Plex Sans Fallback";src:local("Arial");ascent-override:101.32%;descent-override:27.18%;line-gap-override:0%;size-adjust:101.17%}',
	].join(""),
};

export const frexSansGb = localFont({
	src: [
		{
			path: "./fonts/FrexSansGB-Regular.woff2",
			weight: "400",
			style: "normal",
		},
		{
			path: "./fonts/FrexSansGB-Medium.woff2",
			weight: "500",
			style: "normal",
		},
		{
			path: "./fonts/FrexSansGB-SemiBold.woff2",
			weight: "600",
			style: "normal",
		},
		{
			path: "./fonts/FrexSansGB-Bold.woff2",
			weight: "700",
			style: "normal",
		},
	],
	// KingHwa OldSong shares two of these files, so both need the same URL.
	adjustFontFallback: false,
	display: "swap",
	preload: false,
	variable: "--font-frex-sans-gb",
});

// Han characters and Chinese punctuation only; Latin stays with Spectral.
// The face has one weight, so bold falls to Frex Sans, as Chinese printing does.
// `pnpm fonts:build` rebuilds the file from the site's own text.
export const kingHwaOldSong = localFont({
	src: [
		{ path: "./fonts/KingHwaOldSong.woff2", weight: "400", style: "normal" },
		{
			path: "./fonts/FrexSansGB-SemiBold.woff2",
			weight: "600",
			style: "normal",
		},
		{ path: "./fonts/FrexSansGB-Bold.woff2", weight: "700", style: "normal" },
	],
	declarations: [
		{
			prop: "unicode-range",
			value:
				"U+B7, U+2014, U+2018-2019, U+201C-201D, U+2026, U+3000-303F, U+3400-9FFF, U+FF00-FFEF",
		},
	],
	adjustFontFallback: false,
	display: "swap",
	preload: false,
	variable: "--font-kinghwa-old-song",
});

// The hand of the margin in all three languages, cut from Yozai Medium. The file
// holds only the characters of the notes, so nothing else may use it.
export const marginHand = localFont({
	src: "./fonts/MarginHand.woff2",
	adjustFontFallback: false,
	display: "swap",
	preload: false,
	variable: "--font-margin-hand",
});

// Hangul only, in every language: Maru Buri stands among the serifs and IBM Plex
// Sans KR among the sans faces. A page without Korean downloads neither. The files
// hold only the syllables of the site, so `pnpm fonts:build` follows new Korean.
// The sizes make a syllable look as large as a Chinese character beside it.
const maruBuri = localFont({
	src: [
		{ path: "./fonts/KoreanSerif-400.woff2", weight: "400", style: "normal" },
		{ path: "./fonts/KoreanSerif-700.woff2", weight: "700", style: "normal" },
	],
	declarations: [
		{ prop: "unicode-range", value: "U+3131-318E, U+AC00-D7A3" },
		{ prop: "size-adjust", value: "96%" },
	],
	adjustFontFallback: false,
	display: "swap",
	preload: false,
});

const ibmPlexSansKr = localFont({
	src: [
		{ path: "./fonts/KoreanSans-400.woff2", weight: "400", style: "normal" },
		{ path: "./fonts/KoreanSans-500.woff2", weight: "500", style: "normal" },
		{ path: "./fonts/KoreanSans-600.woff2", weight: "600", style: "normal" },
		{ path: "./fonts/KoreanSans-700.woff2", weight: "700", style: "normal" },
	],
	declarations: [
		{ prop: "unicode-range", value: "U+3131-318E, U+AC00-D7A3" },
		{ prop: "size-adjust", value: "101%" },
	],
	adjustFontFallback: false,
	display: "swap",
	preload: false,
});

/** Every stack starts from the first two, so Hangul joins all of them at once. */
export const baseVariables = {
	"--font-spectral": `Spectral, "Spectral Fallback", ${maruBuri.style.fontFamily}`,
	"--font-ibm-plex-sans": `"IBM Plex Sans", "IBM Plex Sans Fallback", ${ibmPlexSansKr.style.fontFamily}`,
	// Only the Japanese pages declare it.
	"--font-ibm-plex-sans-jp": '"IBM Plex Sans JP"',
} as CSSProperties;

/** The Han characters of KingHwa OldSong, as in its `unicode-range` above. */
const HAN =
	"U+B7,U+2014,U+2018-2019,U+201C-201D,U+2026,U+3000-303F,U+3400-9FFF,U+FF00-FFEF";
const face = (family: string, weight: number, file: string) =>
	`@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(${file})format("woff2");unicode-range:${HAN}}`;

/**
 * The Chinese faces are large. The characters at the top of the home page come
 * first, in small files, and every other character follows in the whole faces.
 */
export const firstScreen = {
	song: firstSong,
	css: [
		face("First Song", 400, firstSong),
		...firstSans.flatMap(([weight, file]) => [
			face("First Sans", weight, file),
			...(weight > 500 ? [face("First Song", weight, file)] : []),
		]),
	].join(""),
	variables: {
		"--font-kinghwa-old-song": `"First Song", ${kingHwaOldSong.style.fontFamily}`,
		"--font-frex-sans-gb": `"First Sans", ${frexSansGb.style.fontFamily}`,
	} as CSSProperties,
};

/**
 * Zen Old Mincho and IBM Plex Sans JP with the characters of the Japanese pages,
 * and two characters that IBM Plex Sans JP lacks. Google sends the same faces in
 * more than a hundred slices, with a list that holds up the first picture.
 */
export const japanese = {
	first: japaneseFirst,
	css: `${japaneseFaces}@font-face{font-family:"Japanese Gap";font-weight:500;font-display:swap;src:url(${japaneseGap})format("woff2");unicode-range:U+7CB5,U+95A9}`,
	variables: {
		"--font-ibm-plex-sans-jp": `"IBM Plex Sans JP", "Japanese Gap"`,
	} as CSSProperties,
};

export const fontVariables = [
	frexSansGb.variable,
	kingHwaOldSong.variable,
	marginHand.variable,
].join(" ");
