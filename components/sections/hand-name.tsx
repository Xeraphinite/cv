"use client";

import type { ReactNode } from "react";
import { Silent } from "@/components/layout/reading-text";
import { LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { lauraLatinGlyphs } from "./laura-latin-glyphs";
import { lauraSignatureGlyphs } from "./laura-signature-glyphs";
import { useVoice, Zundamon } from "./voice";

type Glyph = { x: number; width: number; body: ReactNode };

const cell = 1000;
const baseline = 925;
const readingHeight = 400;
const readingScale = 0.4;
/** Keeps the tail of a y clear of the character below. */
const readingLift = 50;
const tones: Record<string, string> = { "\u0300": "grave", "\u0304": "macron" };

/** One syllable above its character, with a pen stroke for the tone. */
function reading(syllable: string, name: string): Glyph {
	const body: ReactNode[] = [];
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
			body.push(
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
			body.push(
				<path key={key} d={glyph.path} transform={`translate(${x} 0)`} />,
			);
			start = x;
			top = glyph.top;
			x += glyph.advance;
		} else if (Object.hasOwn(lauraSignatureGlyphs, letter)) {
			const glyph =
				lauraSignatureGlyphs[letter as keyof typeof lauraSignatureGlyphs];
			body.push(
				<path
					key={key}
					d={glyph.path}
					transform={`translate(${x} 0) scale(1 -1)`}
				/>,
			);
			x += glyph.advance;
		}
	}
	return { x: 0, width: x, body };
}

/**
 * A name in the signature hand with its reading above, for About MDX:
 * `<HandName text="郑恪悠" reading="Zhèng|Kè|yōu" audio="/audio/name-zh.txt" />`.
 * Pressing it says the name. `origin` is the reading that the first one comes
 * from: it stands over it while the second recording of `audio` plays.
 */
export function HandName({
	audio,
	origin,
	text,
	reading: sounds,
}: {
	audio: string;
	origin?: string;
	text: string;
	reading: string;
}) {
	const { part, voice } = useVoice(audio);
	const characters = Array.from(text);
	const syllables = sounds.split("|");

	return (
		<span
			{...voice}
			className="cv-hand-name"
			data-origin={(origin && part === 1) || undefined}
			aria-label={`${text} (${syllables.join(" ")})`}
		>
			<Zundamon />
			{origin ? (
				<span
					className={cn(LEFT_OUT_OF_READER, "cv-hand-origin")}
					aria-hidden="true"
				>
					<Zundamon />
					{origin}
				</span>
			) : null}
			<svg
				viewBox={`0 ${-readingHeight} ${characters.length * cell} ${readingHeight + 1024}`}
				style={{ width: `${(characters.length * cell) / 1024}em` }}
				aria-hidden="true"
			>
				{characters.map((character, index) => {
					if (!Object.hasOwn(lauraSignatureGlyphs, character)) return null;
					const glyph =
						lauraSignatureGlyphs[
							character as keyof typeof lauraSignatureGlyphs
						];
					const above = reading(syllables[index] ?? "", character);
					return (
						<g key={character} transform={`translate(${index * cell} 0)`}>
							<path
								d={glyph.path}
								transform={`translate(${(cell - glyph.advance) / 2} ${baseline}) scale(1 -1)`}
							/>
							<g
								className="cv-hand-reading"
								transform={`translate(${(cell - above.width * readingScale) / 2} ${-readingLift}) scale(${readingScale})`}
							>
								{above.body}
							</g>
						</g>
					);
				})}
			</svg>
			<Silent>{text}</Silent>
		</span>
	);
}
