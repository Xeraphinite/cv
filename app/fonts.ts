import type { CSSProperties } from "react";
import localFont from "next/font/local";
import { IBM_Plex_Sans, IBM_Plex_Sans_JP, Spectral } from "next/font/google";
import type { Locale } from "@/i18n";
import { firstSans, firstSong, japaneseGap } from "./fonts/first.generated";

export const spectral = Spectral({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	style: ["normal", "italic"],
	display: "swap",
	variable: "--font-spectral",
});

export const ibmPlexSans = IBM_Plex_Sans({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	display: "swap",
	variable: "--font-ibm-plex-sans",
});

export const ibmPlexSansJp = IBM_Plex_Sans_JP({
	weight: ["400", "500", "600", "700"],
	display: "swap",
	preload: false,
	variable: "--font-ibm-plex-sans-jp",
});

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
		{ prop: "size-adjust", value: "101%" },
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
		{ prop: "size-adjust", value: "104%" },
	],
	adjustFontFallback: false,
	display: "swap",
	preload: false,
});

/** Every stack starts from these two, so Hangul joins all of them at once. */
export const koreanVariables = {
	"--font-spectral": `${spectral.style.fontFamily}, ${maruBuri.style.fontFamily}`,
	"--font-ibm-plex-sans": `${ibmPlexSans.style.fontFamily}, ${ibmPlexSansKr.style.fontFamily}`,
} as CSSProperties;

// Google serves these in slices, so a page only downloads what it shows.
const serifFamilies: Record<Locale, string[]> = {
	en: [],
	zh: ["Noto+Serif+SC:wght@400;700"],
	ja: ["Zen+Old+Mincho:wght@400;700"],
};

export function getSerifStylesheet(locale: Locale): string | null {
	const families = serifFamilies[locale];
	return families.length
		? `https://fonts.googleapis.com/css2?family=${families.join("&family=")}&display=swap`
		: null;
}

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

/** Two characters of the Japanese pages that IBM Plex Sans JP lacks. */
export const japaneseSans = {
	css: `@font-face{font-family:"Japanese Gap";font-weight:500;font-display:swap;src:url(${japaneseGap})format("woff2");unicode-range:U+7CB5,U+95A9}`,
	variables: {
		"--font-ibm-plex-sans-jp": `${ibmPlexSansJp.style.fontFamily}, "Japanese Gap"`,
	} as CSSProperties,
};

export const fontVariables = [
	spectral.variable,
	ibmPlexSans.variable,
	ibmPlexSansJp.variable,
	frexSansGb.variable,
	kingHwaOldSong.variable,
	marginHand.variable,
].join(" ");
