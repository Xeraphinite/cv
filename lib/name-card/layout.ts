import {
	type SignatureCharacter,
	signatureStrokes,
} from "@/components/sections/laura-signature-strokes";
import {
	CHARACTER_SIZE,
	type PlacedGlyph,
	placeCharacter,
	placeReading,
	READING_HEIGHT,
} from "@/components/sections/signature-geometry";
import { siteQr } from "@/lib/site-qr";
import type { CVData, Locale } from "@/lib/types/cv";

export type Shape = "wide" | "tall";

/**
 * The name card. The page and the pictures to keep are drawn from this one
 * layout, so they cannot drift apart. It has the shape of a Japanese name card,
 * 91 by 55 mm, lying or standing.
 */
export const CARDS = {
	wide: {
		width: 596,
		height: 360,
		/** The left edge of all words. */
		margin: 31,
		/** The name: how wide it is, and where its characters end. */
		name: { width: 226, bottom: 106 },
		latin: { width: 158, y: 121 },
		affiliation: 187,
		contacts: 275,
		/** One module of the code is four units. */
		code: { x: 466, y: 229 },
		/** The figure looks towards the name. Never mirror it: the collar would close the wrong way. */
		portrait: { x: 318, y: -10, size: 292, fades: [150, 226] },
		/** Where the light is when nobody points, on the front and on the back. */
		light: { x: 560, y: 30, reach: 260 },
		boardLight: { x: 430, y: 150, reach: 330 },
	},
	tall: {
		width: 360,
		height: 596,
		margin: 31,
		name: { width: 206, bottom: 102 },
		latin: { width: 146, y: 116 },
		affiliation: 182,
		contacts: 262,
		code: { x: 31, y: 465 },
		portrait: { x: 132, y: 336, size: 262, fades: [700, 800] },
		light: { x: 330, y: 360, reach: 240 },
		boardLight: { x: 210, y: 260, reach: 360 },
	},
} as const;

export const CODE_MODULE = 4;
const LINE = 24;
const CONTACT_LINE = 26;
const TEXT_SIZE = 17;
const CONTACT_SIZE = 14.5;
/** The empty part of the first square, as a share of the name's width. */
const BEARING = { simplified: 0.0463, traditional: 0.0212 };
const LATIN_RATIO = 1080 / 8072;
/** What a reading above the name moves: the name, its Latin form, the rest. */
const READING_SHIFT = { name: 9, latin: 8, rest: 5 };

export interface CardLine {
	key: string;
	text: string;
	x: number;
	/** Of the baseline. */
	y: number;
	size: number;
	weight: 400 | 500 | 600;
	face: "serif" | "sans";
	/** How much of the ink. */
	tone: number;
	href?: string;
}

export interface NameCard {
	shape: Shape;
	name: { text: string; reading?: string; x: number; y: number; width: number };
	latin: { text: string; x: number; y: number; width: number; height: number };
	lines: CardLine[];
	/** The same as plain text. */
	text: string;
}

export function nameCardOf(
	hero: Pick<
		CVData["hero"],
		"name" | "enName" | "furiganaName" | "furigana" | "affiliation"
	>,
	{ email, github }: { email: string; github: string },
	/** What an email address and a website are called. */
	names: { email: string; website: string },
	locale: Locale,
	shape: Shape,
): NameCard {
	const card = CARDS[shape];
	const text = (hero.furiganaName || hero.name).replaceAll("|", "");
	const reading = locale === "ja" ? hero.furigana : undefined;
	const bearing = text.startsWith("鄭")
		? BEARING.traditional
		: BEARING.simplified;
	const readingHeight = reading
		? (READING_HEIGHT / (text.length * CHARACTER_SIZE)) * card.name.width
		: 0;
	const shift = reading ? READING_SHIFT : { name: 0, latin: 0, rest: 0 };
	const { address } = siteQr[locale];
	const [university = "", lab = ""] = hero.affiliation ?? [];

	const contacts = [
		{ key: "email", label: names.email, text: email, href: `mailto:${email}` },
		{
			key: "website",
			label: names.website,
			text: address.replace("https://", ""),
		},
		{
			key: "github",
			label: "GitHub",
			text: github,
			href: `https://github.com/${github}`,
		},
	].filter((contact) => contact.text);
	const column = locale === "en" ? 66 : 58;

	return {
		shape,
		name: {
			text,
			reading,
			x: card.margin - card.name.width * bearing,
			y:
				card.name.bottom -
				card.name.width / text.length -
				readingHeight +
				shift.name,
			width: card.name.width,
		},
		latin: {
			text: hero.enName || hero.name,
			x: card.margin,
			y: card.latin.y + shift.latin,
			width: card.latin.width,
			height: card.latin.width * LATIN_RATIO,
		},
		lines: [
			...[university, lab].filter(Boolean).map(
				(line, index): CardLine => ({
					key: line,
					text: line,
					x: card.margin,
					y: card.affiliation + shift.rest + index * LINE,
					size: TEXT_SIZE,
					weight: 400,
					face: "serif",
					tone: 1,
				}),
			),
			...contacts.flatMap(({ key, label, text, href }, index): CardLine[] => {
				const line = {
					y: card.contacts + index * CONTACT_LINE,
					size: CONTACT_SIZE,
					face: "sans",
				} as const;
				return [
					{
						...line,
						key: `${key}-label`,
						text: label,
						x: card.margin,
						weight: 500,
						tone: 0.68,
					},
					{
						...line,
						key,
						text,
						x: card.margin + column,
						weight: 600,
						tone: 1,
						href,
					},
				];
			}),
		],
		text: [
			[text, hero.enName].filter(Boolean).join(" "),
			[university, lab].filter(Boolean).join(locale === "en" ? ", " : " "),
			email,
			address,
			github && `https://github.com/${github}`,
		]
			.filter(Boolean)
			.join("\n"),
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
