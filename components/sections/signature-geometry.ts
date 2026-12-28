import { lauraSignatureGlyphs } from "./laura-signature-glyphs";

/** Where the glyphs of the handwritten name stand, for the page and the card. */
export const CHARACTER_SIZE = 1024;
export const READING_HEIGHT = 240;
const SIGNATURE_BASELINE = 925;
const READING_BASELINE = 210;
const READING_SCALE = 0.24;

type GlyphCharacter = keyof typeof lauraSignatureGlyphs;

export interface PlacedGlyph {
	key: string;
	path: string;
	x: number;
	y: number;
	/** The outlines grow upwards, so they are always mirrored as well. */
	scale: number;
}

function isGlyphCharacter(value: string): value is GlyphCharacter {
	return Object.hasOwn(lauraSignatureGlyphs, value);
}

export const transformOf = ({ x, y, scale }: PlacedGlyph) =>
	`translate(${x} ${y}) scale(${scale} -${scale})`;

/** One character of the name in its square. */
export function placeCharacter(
	character: GlyphCharacter,
	index: number,
): PlacedGlyph {
	const { advance, path } = lauraSignatureGlyphs[character];
	return {
		key: `${character}-${index}`,
		path,
		x: index * CHARACTER_SIZE + (CHARACTER_SIZE - advance) / 2,
		y: SIGNATURE_BASELINE,
		scale: 1,
	};
}

/** The reading above the name, each part centred over its character. */
export function placeReading(segments: string[]): PlacedGlyph[] {
	return segments.flatMap((segment, segmentIndex) => {
		const glyphs = Array.from(segment)
			.filter(isGlyphCharacter)
			.map((character) => lauraSignatureGlyphs[character]);
		const last = glyphs.at(-1);
		if (!last) return [];
		const right =
			glyphs.slice(0, -1).reduce((total, { advance }) => total + advance, 0) +
			last.bounds[2];
		let x =
			segmentIndex * CHARACTER_SIZE +
			CHARACTER_SIZE / 2 -
			((glyphs[0].bounds[0] + right) / 2) * READING_SCALE;

		return glyphs.map(({ advance, path }, index) => {
			const placed = {
				key: `${segment}-${segmentIndex}-${index}`,
				path,
				x,
				y: READING_BASELINE,
				scale: READING_SCALE,
			};
			x += advance * READING_SCALE;
			return placed;
		});
	});
}
