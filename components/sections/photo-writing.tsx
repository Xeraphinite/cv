import { type CSSProperties, useId } from "react";
import recordings from "@/lib/handwriting.generated.json";

interface Stroke {
	/** The shape of the stroke. */
	d: string;
	/** The way of the pen, and how wide it is. */
	way: string;
	width: number;
	color: string;
	delay: number;
	length: number;
}

const writings: Partial<Record<string, Stroke[]>> = recordings;

/** What it says, for screen readers. Change it together with the recording. */
const WORDS = "It's me! My best shot! 2026.5.";

/**
 * What the owner wrote on the instant photo, stroke by stroke as they wrote it.
 * Recorded with `pnpm handwriting`. It lies on the whole print, frame included.
 */
export function PhotoWriting({ locale = "en" }: { locale?: string }) {
	const id = useId();
	const strokes = writings[locale] ?? writings.all ?? [];

	return (
		<figcaption>
			<span className="sr-only" lang="en">
				{WORDS}
			</span>
			<svg
				className="cv-photo-writing"
				viewBox="0 0 1000 1096"
				aria-hidden="true"
			>
				{strokes.map((stroke, i) => (
					// The order of the strokes never changes.
					// biome-ignore lint/suspicious/noArrayIndexKey: see above.
					<g key={i}>
						<mask
							id={`${id}${i}`}
							maskUnits="userSpaceOnUse"
							x="0"
							y="0"
							width="1000"
							height="1096"
						>
							<path
								d={stroke.way}
								pathLength={1}
								strokeWidth={stroke.width}
								style={
									{
										"--delay": `${stroke.delay}ms`,
										"--length": `${stroke.length}ms`,
									} as CSSProperties
								}
							/>
						</mask>
						<path d={stroke.d} fill={stroke.color} mask={`url(#${id}${i})`} />
					</g>
				))}
			</svg>
		</figcaption>
	);
}
