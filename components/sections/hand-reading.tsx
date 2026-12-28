import type { ReactNode } from "react";
import { lauraLatinGlyphs } from "./laura-latin-glyphs";
import { lauraSignatureGlyphs } from "./laura-signature-glyphs";

const tones: Record<string, string> = { "\u0300": "grave", "\u0304": "macron" };

/**
 * One syllable in the signature hand, with a pen stroke for the tone: a drawing
 * for each letter, and how wide they are together.
 */
export function drawSyllable(syllable: string, name: string) {
	const letters: ReactNode[] = [];
	let x = 0;
	let top = 0;
	let start = 0;
	for (const [index, letter] of Array.from(
		syllable.normalize("NFD"),
	).entries()) {
		const key = `${name}-${index}`;
		if (letter in tones) {
			const middle = (start + x) / 2;
			const y = top - 130;
			letters.push(
				<path
					key={key}
					className="cv-hand-tone"
					d={
						tones[letter] === "macron"
							? `M${middle - 150} ${y}Q${middle} ${y - 34} ${middle + 160} ${y - 8}`
							: `M${middle - 120} ${y - 110}Q${middle - 10} ${y - 66} ${middle + 70} ${y + 20}`
					}
				/>,
			);
		} else if (Object.hasOwn(lauraLatinGlyphs, letter)) {
			const glyph = lauraLatinGlyphs[letter as keyof typeof lauraLatinGlyphs];
			letters.push(
				<path key={key} d={glyph.path} transform={`translate(${x} 0)`} />,
			);
			start = x;
			top = glyph.top;
			x += glyph.advance;
		} else if (Object.hasOwn(lauraSignatureGlyphs, letter)) {
			const glyph =
				lauraSignatureGlyphs[letter as keyof typeof lauraSignatureGlyphs];
			letters.push(
				<path
					key={key}
					d={glyph.path}
					transform={`translate(${x} 0) scale(1 -1)`}
				/>,
			);
			x += glyph.advance;
		}
	}
	return { width: x, letters };
}
