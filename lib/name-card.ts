import {
	CHARACTER_SIZE,
	type PlacedGlyph,
	placeCharacter,
	placeReading,
	READING_HEIGHT,
} from "@/components/sections/signature-geometry";
import {
	type SignatureCharacter,
	signatureStrokes,
} from "@/components/sections/laura-signature-strokes";
import { QR_SIZE, siteQr } from "@/lib/site-qr";
import type { CVData, Locale } from "@/lib/types/cv";

/**
 * The name card. The page and the picture to copy are both drawn from this one
 * layout, so they cannot drift apart. It has the shape of a Japanese name card,
 * 55 by 91 mm, and one unit is one dot of the portrait.
 */
export const CARD = { width: 360, height: 596 };
const MARGIN = 26;
export const PORTRAIT = { x: 28, y: 276, size: 320 };

/** Ten pixels for each module in the picture, so that its edges are sharp. */
const MODULE = 10 / 3;
export const QR = {
	x: CARD.width - MARGIN - QR_SIZE * MODULE,
	y: 30,
	module: MODULE,
};

const NAME_WIDTH = 190;
/** The empty part of the first square, as a share of the name's width. */
const BEARING = { simplified: 0.0463, traditional: 0.0212 };
const LATIN_SHARE = 0.881;
const LATIN_RATIO = 1080 / 8072;

export interface CardLine {
	key: "affiliation" | "lab" | "location" | "email" | "address";
	text: string;
	/** Of the baseline. */
	y: number;
	size: number;
	weight: 400 | 500;
	face: "serif" | "sans";
	/** How much of the ink. */
	tone: number;
}

export interface NameCard {
	name: { text: string; reading?: string; x: number; y: number; width: number };
	latin: { text: string; x: number; y: number; width: number; height: number };
	lines: (CardLine & { x: number })[];
	/** The same as plain text. */
	text: string;
	address: string;
}

export function nameCardOf(
	hero: Pick<
		CVData["hero"],
		"name" | "enName" | "furiganaName" | "furigana" | "affiliation" | "location"
	>,
	email: string,
	locale: Locale,
): NameCard {
	const text = (hero.furiganaName || hero.name).replaceAll("|", "");
	const reading = locale === "ja" ? hero.furigana : undefined;
	const bearing = text.startsWith("鄭")
		? BEARING.traditional
		: BEARING.simplified;
	const top = reading ? 24 : 18;
	const readingHeight = reading
		? (READING_HEIGHT / (text.length * CHARACTER_SIZE)) * NAME_WIDTH
		: 0;
	const nameHeight = NAME_WIDTH / text.length;
	const latinWidth = NAME_WIDTH * LATIN_SHARE;
	const latinTop = top + readingHeight + nameHeight + 5;
	const { address } = siteQr[locale];
	const [university = "", lab = ""] = hero.affiliation ?? [];
	const lines: CardLine[] = [
		{
			key: "affiliation",
			text: university,
			y: 153,
			size: 16,
			weight: 400,
			face: "serif",
			tone: 1,
		},
		{
			key: "lab",
			text: lab,
			y: 175,
			size: 16,
			weight: 400,
			face: "serif",
			tone: 1,
		},
		{
			key: "location",
			text: hero.location,
			y: 197,
			size: 14,
			weight: 400,
			face: "serif",
			tone: 0.72,
		},
		{
			key: "email",
			text: email,
			y: 233,
			size: 14,
			weight: 500,
			face: "sans",
			tone: 1,
		},
		{
			key: "address",
			text: address.replace("https://", ""),
			y: 255,
			size: 14,
			weight: 500,
			face: "sans",
			tone: 1,
		},
	];
	const filled = lines.filter((line) => line.text);

	return {
		name: {
			text,
			reading,
			x: MARGIN - NAME_WIDTH * bearing,
			y: top,
			width: NAME_WIDTH,
		},
		latin: {
			text: hero.enName || hero.name,
			x: MARGIN,
			y: latinTop,
			width: latinWidth,
			height: latinWidth * LATIN_RATIO,
		},
		// The reading above the name moves everything below it a little.
		lines: filled.map((line) => ({
			...line,
			x: MARGIN,
			y: line.y + (reading ? 8 : 0),
		})),
		text: [
			[text, hero.enName].filter(Boolean).join(" "),
			[university, lab].filter(Boolean).join(locale === "en" ? ", " : " "),
			hero.location,
			email,
			address,
		]
			.filter(Boolean)
			.join("\n"),
		address,
	};
}

/** The outlines of the handwritten name, and the width they are drawn for. */
export function nameGlyphs({ text, reading }: NameCard["name"]) {
	const characters = Array.from(text).filter(
		(character): character is SignatureCharacter =>
			character in signatureStrokes,
	);
	const segments = reading?.split("|") ?? [];
	const above = segments.length === characters.length ? READING_HEIGHT : 0;
	return {
		width: characters.length * CHARACTER_SIZE,
		glyphs: [
			...(above ? placeReading(segments) : []),
			...characters.map((character, index): PlacedGlyph => {
				const glyph = placeCharacter(character, index);
				return { ...glyph, y: glyph.y + above };
			}),
		],
	};
}
