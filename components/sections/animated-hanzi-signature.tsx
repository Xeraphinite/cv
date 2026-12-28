"use client";

import { useId, useState } from "react";
import { drawSyllable } from "./hand-reading";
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
	/** One part for each character, with "|" between them. */
	reading?: string;
	/** The reading stays away until the name is pointed at (see `.cv-voiced`). */
	readsOnHover?: boolean;
	/** Written at once in so many milliseconds, not when the pointer comes. */
	writtenIn?: number;
}

/** The card is still on its way. */
const START_PAUSE = 320;
const CHARACTER_PAUSE = 100;
const STROKE_PAUSE = 24;
/** From one letter of a reading to the next. */
const LETTER_PAUSE = 45;
/** Latin letters are lower than kana, so they may be larger. */
const LATIN_SCALE = 0.3;
const LATIN_BASELINE = 178;

function isSignatureCharacter(value: string): value is SignatureCharacter {
	return value in signatureStrokes;
}

/** The letters of one part of the reading, over the character that they belong to. */
function lettersOver(segment: string, index: number) {
	if (!/[a-z]/i.test(segment)) {
		return placeReading([...Array(index).fill(""), segment]).map((glyph) => (
			<path key={glyph.key} d={glyph.path} transform={transformOf(glyph)} />
		));
	}
	const { letters, width } = drawSyllable(segment, segment);
	const x = (index + 0.5) * CHARACTER_SIZE - (width * LATIN_SCALE) / 2;
	return letters.map((letter, place) => (
		<g
			// biome-ignore lint/suspicious/noArrayIndexKey: the letters never move.
			key={place}
			transform={`translate(${x} ${LATIN_BASELINE}) scale(${LATIN_SCALE})`}
		>
			{letter}
		</g>
	));
}

/**
 * The reading above the name. While the name is written, each part of it comes
 * letter by letter as soon as its character is finished.
 */
function HandwrittenReading({
	segments,
	width,
	startsAt,
	onHover,
}: {
	segments: string[];
	width: number;
	/** When each character is finished, in milliseconds. */
	startsAt?: number[];
	onHover?: boolean;
}) {
	return (
		<svg
			className="cv-hanzi-signature-reading"
			data-on-hover={onHover}
			viewBox={`0 0 ${width} ${READING_HEIGHT}`}
			aria-hidden="true"
		>
			{segments.map((segment, index) =>
				lettersOver(segment, index).map((letter, place) => (
					<g
						key={letter.key}
						className={startsAt && "cv-hanzi-signature-letter"}
						style={
							startsAt && {
								animationDelay: `${startsAt[index] + place * LETTER_PAUSE}ms`,
							}
						}
					>
						{letter}
					</g>
				)),
			)}
		</svg>
	);
}

export function AnimatedHanziSignature({
	text,
	reading,
	readsOnHover,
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
	let total = 0;
	const finished = characters.map((character) => {
		for (const [, duration] of signatureStrokes[character]) {
			total += duration + STROKE_PAUSE;
		}
		total += CHARACTER_PAUSE;
		return total - CHARACTER_PAUSE - STROKE_PAUSE;
	});
	const pace = writtenIn ? writtenIn / total : 1;
	const start = writtenIn ? START_PAUSE : 0;
	let elapsed = start / pace;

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
			onAnimationEnd={({ currentTarget }) => {
				// The last letter of the reading comes after the last stroke.
				if (
					currentTarget
						.getAnimations({ subtree: true })
						.every(({ playState }) => playState === "finished")
				) {
					setPhase("done");
				}
			}}
		>
			{readingSegments.length === characters.length ? (
				<HandwrittenReading
					segments={readingSegments}
					width={width}
					onHover={readsOnHover}
					startsAt={
						writing ? finished.map((time) => start + time * pace) : undefined
					}
				/>
			) : null}
			<svg viewBox={`0 0 ${width} ${CHARACTER_SIZE}`} aria-hidden="true">
				{characters.map((character, index) => {
					const glyph = placeCharacter(character, index);
					const maskId = `signature-${signatureId}-${index}`;
					const strokes = signatureStrokes[character];
					const paths =
						writing &&
						strokes.map(([path, duration]) => {
							const delay = elapsed;
							elapsed += duration + STROKE_PAUSE;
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
