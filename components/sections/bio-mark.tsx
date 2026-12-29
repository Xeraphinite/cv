"use client";

import type { ReactNode } from "react";
import { DotModel } from "@/components/ui/dot-model";
import { HeldSign } from "@/components/ui/held-sign";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import type { SceneName } from "@/lib/dot-model";

/**
 * Line drawings with one loose part each, which moves while the word is pointed
 * at. The card shows the same thing as a model.
 */
const marks = {
	// The tube comes down to focus.
	research: {
		model: "microscope",
		drawing: (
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
	},
	// The two letters trade places.
	drift: {
		model: "blocks",
		drawing: (
			<>
				<path className="cv-mark-latin" d="M2.5 11 6 2.5 9.5 11M3.7 8.2h4.6" />
				<path
					className="cv-mark-han"
					d="M13 14h8.5M17.2 12v2M20 14c-.8 3.2-3.3 5.9-6.4 7.4M14.6 14c.8 3.2 3.3 5.9 6.4 7.4"
				/>
			</>
		),
	},
	// The paints swell one after another.
	craft: {
		model: "page",
		drawing: (
			<>
				<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2.2-1.2 1.7-2.4-.7-1.6.4-3 2-3H18a3 3 0 0 0 3-3C21 7 17 3 12 3Z" />
				<circle className="cv-mark-paint" cx="7.8" cy="12" r="1.3" />
				<circle className="cv-mark-paint" cx="10.2" cy="7.8" r="1.3" />
				<circle className="cv-mark-paint" cx="15" cy="8" r="1.3" />
			</>
		),
	},
	// The buttons go down in turn.
	beat: {
		model: "decks",
		drawing: (
			<>
				<rect x="2" y="6" width="20" height="12.5" rx="6" />
				<path d="M8.2 10.2v4M6.2 12.2h4" />
				<circle className="cv-mark-button" cx="14.8" cy="13.6" r="1.5" />
				<circle className="cv-mark-button" cx="17.6" cy="10.8" r="1.5" />
			</>
		),
	},
} satisfies Record<string, { model: SceneName; drawing: ReactNode }>;

export type BioMarkEffect = keyof typeof marks;

/**
 * What the owner is, for About MDX: `<BioMark effect="craft">…</BioMark>`.
 * It looks like the other words with a sign, and its card holds a model.
 */
export function BioMark({
	children,
	effect = "craft",
}: {
	children: ReactNode;
	effect?: BioMarkEffect;
}) {
	const { model, drawing } = marks[effect];

	return (
		<HoverCard>
			<HoverCardTrigger asChild>
				{/* Safari's Reader leaves a <button> out of the text. */}
				<span
					role="button"
					tabIndex={0}
					className="cv-bio-mark cv-toy cv-word cv-locale-sans font-medium"
					data-hover-sound="tick"
				>
					<HeldSign
						whole={14}
						sign={
							<svg
								className="cv-bio-mark-icon"
								viewBox="0 0 24 24"
								aria-hidden="true"
							>
								{drawing}
							</svg>
						}
					>
						{children}
					</HeldSign>
				</span>
			</HoverCardTrigger>
			<HoverCardContent
				side="bottom"
				align="start"
				sideOffset={8}
				collisionPadding={16}
				className="cv-hover-card cv-mark-card"
			>
				<DotModel scene={model} playing />
			</HoverCardContent>
		</HoverCard>
	);
}
