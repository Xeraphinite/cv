import { type CSSProperties, useId } from "react";
import recordings from "@/lib/handwriting.generated.json";
import { adaptiveInk } from "@/lib/ink";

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

const writings: Partial<Record<string, Stroke[]>> = recordings.writings;

/** What it says, for screen readers. Change it together with the recording. */
const WORDS = "My best shot! It's me! 2026.5.";

/**
 * What the owner wrote on the instant photo, stroke by stroke as they wrote it.
 * Recorded with `pnpm handwriting`. It lies on the whole print, frame included.
 */
export function PhotoWriting({ locale = "en" }: { locale?: string }) {
	const id = useId();
	const strokes = writings[locale] ?? writings.all ?? [];
	const onLight = `${id}light`;
	const onPhoto = `${id}photo`;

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
				<clipPath id={onPhoto}>
					<path d={recordings.light.window} />
				</clipPath>
				<clipPath id={onLight}>
					<path d={recordings.light.paper} />
					<path d={recordings.light.photo} />
				</clipPath>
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
						<g mask={`url(#${id}${i})`}>
							{stroke.color === adaptiveInk.name ? (
								<>
									<path
										d={stroke.d}
										fill={adaptiveInk.onDark}
										clipPath={`url(#${onPhoto})`}
									/>
									<path
										d={stroke.d}
										fill={adaptiveInk.onLight}
										clipPath={`url(#${onLight})`}
									/>
								</>
							) : (
								<path d={stroke.d} fill={stroke.color} />
							)}
						</g>
					</g>
				))}
			</svg>
		</figcaption>
	);
}
