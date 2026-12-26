"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Line drawings with one loose part each. The part moves on hover or tap. */
const marks = {
	// The tube comes down to focus.
	research: (
		<>
			<g className="cv-mark-tube">
				<rect
					x="9"
					y="2.6"
					width="5"
					height="9"
					rx="1.6"
					transform="rotate(-30 11.5 7)"
				/>
			</g>
			<path d="M15.2 9.2a6.2 6.2 0 0 1-.7 11.3M5 21h14M6.5 16.6h6.5" />
		</>
	),
	// The two letters trade places.
	drift: (
		<>
			<path className="cv-mark-latin" d="M2.5 11 6 2.5 9.5 11M3.7 8.2h4.6" />
			<path
				className="cv-mark-han"
				d="M13 14h8.5M17.2 12v2M20 14c-.8 3.2-3.3 5.9-6.4 7.4M14.6 14c.8 3.2 3.3 5.9 6.4 7.4"
			/>
		</>
	),
	// The paints swell one after another.
	craft: (
		<>
			<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2.2-1.2 1.7-2.4-.7-1.6.4-3 2-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3Z" />
			<circle className="cv-mark-paint" cx="7.8" cy="12" r="1.3" />
			<circle className="cv-mark-paint" cx="10.2" cy="7.8" r="1.3" />
			<circle className="cv-mark-paint" cx="15" cy="8" r="1.3" />
		</>
	),
	// The buttons go down in turn.
	beat: (
		<>
			<rect x="2" y="6" width="20" height="12.5" rx="6" />
			<path d="M8.2 10.2v4M6.2 12.2h4" />
			<circle className="cv-mark-button" cx="14.8" cy="13.6" r="1.5" />
			<circle className="cv-mark-button" cx="17.6" cy="10.8" r="1.5" />
		</>
	),
	// The tassel swings.
	graduate: (
		<>
			<path d="M12 4 2.5 9 12 14l9.5-5L12 4ZM6.2 11.4V16c0 1.6 2.6 3 5.8 3s5.8-1.4 5.8-3v-4.6" />
			<path className="cv-mark-tassel" d="M21.5 9v6.5" />
		</>
	),
};

export type BioMarkEffect = keyof typeof marks;

const TAP_DURATION_MS = 900;

/**
 * An inline phrase with a small drawing after it, for About MDX:
 * `<BioMark effect="craft">…</BioMark>`.
 */
export function BioMark({
	children,
	className,
	effect = "craft",
}: {
	children: ReactNode;
	className?: string;
	effect?: BioMarkEffect;
}) {
	const [isTapped, setIsTapped] = useState(false);
	const timeout = useRef<number | undefined>(undefined);

	useEffect(() => () => window.clearTimeout(timeout.current), []);

	return (
		<span
			className={cn("cv-bio-mark", className)}
			data-active={isTapped || undefined}
			onPointerDown={(event) => {
				if (event.pointerType === "mouse") return;
				window.clearTimeout(timeout.current);
				setIsTapped(true);
				timeout.current = window.setTimeout(
					() => setIsTapped(false),
					TAP_DURATION_MS,
				);
			}}
		>
			<span className="cv-bio-mark-text">{children}</span>
			<span className="cv-inline-icon" aria-hidden="true">
				<svg className="cv-bio-mark-icon" viewBox="0 0 24 24">
					{marks[effect]}
				</svg>
			</span>
		</span>
	);
}
