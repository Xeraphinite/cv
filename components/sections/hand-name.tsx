"use client";

import { Silent } from "@/components/layout/reading-text";
import { drawSyllable } from "./hand-reading";
import { lauraSignatureGlyphs } from "./laura-signature-glyphs";
import { ReadingTip, SpokenLanguage, useVoice, Zundamon } from "./voice";

const cell = 1000;
const baseline = 925;
const readingHeight = 400;
const readingScale = 0.4;
/** Keeps the tail of a y clear of the character below. */
const readingLift = 50;

/**
 * A name in the signature hand with its reading above, for About MDX:
 * `<HandName text="郑恪悠" reading="Zhèng|Kè|yōu" audio="/audio/name-zh.txt" />`.
 * Pressing it says the name. `other` is the reading of the second recording of
 * `audio`, and shows while that one plays.
 */
export function HandName({
	audio,
	other,
	text,
	reading,
}: {
	audio: string;
	other?: string;
	text: string;
	reading: string;
}) {
	const { isSpeaking, lang, part, turn, voice } = useVoice(audio);
	const characters = Array.from(text);
	const syllables = reading.split("|");
	const isOther = other !== undefined && isSpeaking && turn + (part ?? 0) > 0;

	return (
		<ReadingTip
			points={false}
			reading={other ?? ""}
			speaks={lang}
			isPlaying={part !== undefined}
			stays={isOther}
		>
			<span
				{...voice}
				className="cv-hand-name"
				data-other={isOther || undefined}
				aria-label={`${text} (${syllables.join(" ")})`}
			>
				<Zundamon />
				<SpokenLanguage lang={lang} />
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
		</ReadingTip>
	);
}
