"use client";

import { Silent } from "@/components/layout/reading-text";
import { LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { drawSyllable } from "./hand-reading";
import { lauraSignatureGlyphs } from "./laura-signature-glyphs";
import { useVoice, Zundamon } from "./voice";

const cell = 1000;
const baseline = 925;
const readingHeight = 400;
const readingScale = 0.4;
/** Keeps the tail of a y clear of the character below. */
const readingLift = 50;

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
	reading,
}: {
	audio: string;
	origin?: string;
	text: string;
	reading: string;
}) {
	const { part, voice } = useVoice(audio);
	const characters = Array.from(text);
	const syllables = reading.split("|");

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
					const above = drawSyllable(syllables[index] ?? "", character);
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
								{above.letters}
							</g>
						</g>
					);
				})}
			</svg>
			<Silent>{text}</Silent>
		</span>
	);
}
