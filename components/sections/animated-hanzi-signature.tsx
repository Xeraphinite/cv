"use client";

import { useId, useState } from "react";
import { lauraSignatureGlyphs } from "./laura-signature-glyphs";
import {
	signatureStrokes,
	type SignatureCharacter,
} from "./laura-signature-strokes";

interface AnimatedHanziSignatureProps {
	text: string;
	reading?: string;
}

const CHARACTER_SIZE = 1024;
const SIGNATURE_BASELINE = 925;
const READING_HEIGHT = 240;
const READING_BASELINE = 210;
const READING_SCALE = 0.24;
const CHARACTER_PAUSE = 100;
const STROKE_PAUSE = 24;

type LauraGlyphCharacter = keyof typeof lauraSignatureGlyphs;

function isSignatureCharacter(value: string): value is SignatureCharacter {
	return value in signatureStrokes;
}

function isLauraGlyphCharacter(value: string): value is LauraGlyphCharacter {
	return value in lauraSignatureGlyphs;
}

function HandwrittenReading({
	segments,
	width,
}: {
	segments: string[];
	width: number;
}) {
	return (
		<svg
			className="cv-hanzi-signature-reading"
			viewBox={`0 0 ${width} ${READING_HEIGHT}`}
			aria-hidden="true"
		>
			{segments.map((segment, segmentIndex) => {
				const glyphs = Array.from(segment).filter(isLauraGlyphCharacter);
				const lastGlyph = glyphs.at(-1);
				const visibleLeft = glyphs[0]
					? lauraSignatureGlyphs[glyphs[0]].bounds[0]
					: 0;
				const visibleRight = lastGlyph
					? glyphs
							.slice(0, -1)
							.reduce(
								(total, character) =>
									total + lauraSignatureGlyphs[character].advance,
								0,
							) + lauraSignatureGlyphs[lastGlyph].bounds[2]
					: 0;
				let glyphOffset =
					segmentIndex * CHARACTER_SIZE +
					CHARACTER_SIZE / 2 -
					((visibleLeft + visibleRight) / 2) * READING_SCALE;

				return (
					<g key={`${segment}-${segmentIndex}`}>
						{glyphs.map((character, glyphIndex) => {
							const glyph = lauraSignatureGlyphs[character];
							const transform = `translate(${glyphOffset} ${READING_BASELINE}) scale(${READING_SCALE} -${READING_SCALE})`;
							glyphOffset += glyph.advance * READING_SCALE;

							return (
								<path
									key={`${character}-${glyphIndex}`}
									d={glyph.path}
									transform={transform}
								/>
							);
						})}
					</g>
				);
			})}
		</svg>
	);
}

export function AnimatedHanziSignature({
	text,
	reading,
}: AnimatedHanziSignatureProps) {
	const characters = Array.from(text).filter(isSignatureCharacter);
	const readingSegments = reading?.split("|") ?? [];
	const width = characters.length * CHARACTER_SIZE;
	const signatureId = useId().replaceAll(":", "");
	const [phase, setPhase] = useState<"idle" | "writing" | "done">("idle");
	const writing = phase === "writing";

	if (characters.length === 0) return null;

	const accessibleReading = readingSegments.join(" ");
	const label = accessibleReading ? `${text} (${accessibleReading})` : text;
	let elapsed = 0;

	return (
		<span
			className="cv-hanzi-signature"
			role="img"
			aria-label={label}
			data-name-form={characters[0] === "鄭" ? "traditional" : "simplified"}
			data-writing={writing}
			onPointerEnter={() => {
				if (
					phase === "idle" &&
					!window.matchMedia("(prefers-reduced-motion: reduce)").matches
				) {
					setPhase("writing");
				}
			}}
		>
			{readingSegments.length === characters.length ? (
				<HandwrittenReading segments={readingSegments} width={width} />
			) : null}
			<svg viewBox={`0 0 ${width} ${CHARACTER_SIZE}`} aria-hidden="true">
				{characters.map((character, index) => {
					const glyph = lauraSignatureGlyphs[character];
					const offset =
						index * CHARACTER_SIZE + (CHARACTER_SIZE - glyph.advance) / 2;
					const maskId = `signature-${signatureId}-${index}`;
					const strokes = signatureStrokes[character];
					const paths =
						writing &&
						strokes.map(([path, duration], strokeIndex) => {
							const delay = elapsed;
							elapsed += duration + STROKE_PAUSE;
							const last =
								index === characters.length - 1 &&
								strokeIndex === strokes.length - 1;
							return (
								<path
									key={path}
									className="cv-hanzi-signature-stroke"
									d={path}
									pathLength={1}
									style={{
										animationDelay: `${delay}ms`,
										animationDuration: `${duration}ms`,
									}}
									onAnimationEnd={last ? () => setPhase("done") : undefined}
								/>
							);
						});
					elapsed += CHARACTER_PAUSE;

					return (
						<g
							key={maskId}
							transform={`translate(${offset} ${SIGNATURE_BASELINE}) scale(1 -1)`}
						>
							{/* A single accumulating mask keeps crossings solid and paints the ink only once. */}
							{writing && (
								<mask id={maskId} style={{ maskType: "alpha" }}>
									{paths}
								</mask>
							)}
							<path
								className="cv-hanzi-signature-glyph"
								d={glyph.path}
								mask={writing ? `url(#${maskId})` : undefined}
							/>
						</g>
					);
				})}
			</svg>
		</span>
	);
}
