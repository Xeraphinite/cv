"use client";

import { useId, useState } from "react";
import {
	signatureStrokes,
	type SignatureCharacter,
} from "./laura-signature-strokes";
import {
	CHARACTER_SIZE,
	placeCharacter,
	placeReading,
	READING_HEIGHT,
	transformOf,
} from "./signature-geometry";

interface AnimatedHanziSignatureProps {
	text: string;
	reading?: string;
	/** Written at once in so many milliseconds, not when the pointer comes. */
	writtenIn?: number;
}

/** The card is still on its way. */
const START_PAUSE = 320;
const CHARACTER_PAUSE = 100;
const STROKE_PAUSE = 24;

function isSignatureCharacter(value: string): value is SignatureCharacter {
	return value in signatureStrokes;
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
			{placeReading(segments).map((glyph) => (
				<path key={glyph.key} d={glyph.path} transform={transformOf(glyph)} />
			))}
		</svg>
	);
}

export function AnimatedHanziSignature({
	text,
	reading,
	writtenIn,
}: AnimatedHanziSignatureProps) {
	const characters = Array.from(text).filter(isSignatureCharacter);
	const readingSegments = reading?.split("|") ?? [];
	const width = characters.length * CHARACTER_SIZE;
	const signatureId = useId().replaceAll(":", "");
	const [phase, setPhase] = useState<"idle" | "writing" | "done">(
		writtenIn ? "writing" : "idle",
	);
	const writing = phase === "writing";

	if (characters.length === 0) return null;

	const accessibleReading = readingSegments.join(" ");
	const label = accessibleReading ? `${text} (${accessibleReading})` : text;
	const total = characters.reduce(
		(sum, character) =>
			signatureStrokes[character].reduce(
				(time, [, duration]) => time + duration + STROKE_PAUSE,
				sum + CHARACTER_PAUSE,
			),
		0,
	);
	const pace = writtenIn ? writtenIn / total : 1;
	let elapsed = writtenIn ? START_PAUSE / pace : 0;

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
					const glyph = placeCharacter(character, index);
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
										animationDelay: `${delay * pace}ms`,
										animationDuration: `${duration * pace}ms`,
									}}
									onAnimationEnd={last ? () => setPhase("done") : undefined}
								/>
							);
						});
					elapsed += CHARACTER_PAUSE;

					return (
						<g key={maskId} transform={transformOf(glyph)}>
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
