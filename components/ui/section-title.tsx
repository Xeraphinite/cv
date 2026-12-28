"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

/**
 * Phosphor Duotone (MIT), taken apart so that one part of each can move.
 * `cv-title-tone` is the second tone. The motion is in globals.css.
 */
const icons = {
	// The hand waves from the wrist.
	about: (
		<g className="cv-title-hand" fill="currentColor" stroke="none">
			<path
				className="cv-title-tone"
				d="M184 213.27A80 80 0 0 1 74.7 184l-40-69.32a20 20 0 0 1 34.64-20L55.08 70a20 20 0 0 1 34.65-20l6.92 12a20 20 0 0 1 34.64-20l30 52A20 20 0 0 1 196 74l17.31 30A80 80 0 0 1 184 213.27"
			/>
			<path d="m220.17 100l-17.31-30a28 28 0 0 0-38.24-10.25a27.7 27.7 0 0 0-9 8.34L138.2 38a28 28 0 0 0-48.48 0a28 28 0 0 0-41.57 36l1.59 2.76A27.7 27.7 0 0 0 38 80.41a28 28 0 0 0-10.24 38.25l40 69.32a87.47 87.47 0 0 0 53.43 41a88.6 88.6 0 0 0 22.92 3a88 88 0 0 0 76.06-132Zm-6.66 62.64A72 72 0 0 1 81.62 180l-40-69.32a12 12 0 0 1 20.78-12L81.63 132a8 8 0 1 0 13.85-8L62 66a12 12 0 1 1 20.78-12L114 108a8 8 0 1 0 13.85-8l-24.28-42a12 12 0 1 1 20.78-12l33.42 57.9a48 48 0 0 0-5.54 60.6a8 8 0 0 0 13.24-9a32 32 0 0 1 7.31-43.5a8 8 0 0 0 2.13-10.4L168.23 90A12 12 0 1 1 189 78l17.31 30a71.56 71.56 0 0 1 7.2 54.62Z" />
			<path d="M184.25 31.71A8 8 0 0 1 194 26a59.62 59.62 0 0 1 36.53 28l.33.57a8 8 0 1 1-13.85 8l-.33-.57a43.67 43.67 0 0 0-26.8-20.5a8 8 0 0 1-5.63-9.79M80.89 237a8 8 0 0 1-11.23 1.33A119.6 119.6 0 0 1 40.06 204a8 8 0 0 1 13.86-8a103.7 103.7 0 0 0 25.64 29.72A8 8 0 0 1 80.89 237" />
		</g>
	),
	// The two lines are printed again.
	news: (
		<>
			<path
				className="cv-title-tone"
				d="M224 64v120a16 16 0 0 1-16 16H32a16 16 0 0 0 16-16V64a8 8 0 0 1 8-8h160a8 8 0 0 1 8 8"
			/>
			<path d="M32 200a16 16 0 0 0 16-16V64a8 8 0 0 1 8-8h160a8 8 0 0 1 8 8v120a16 16 0 0 1-16 16ZM32 200a16 16 0 0 1-16-15.9V88" />
			<path className="cv-title-line" pathLength="1" d="M96 112h80" />
			<path className="cv-title-line" pathLength="1" d="M96 144h80" />
		</>
	),
	// One page turns over the spine.
	publications: (
		<>
			<path
				className="cv-title-tone"
				d="M232 56v144h-72a32 32 0 0 0-32 32V88a32 32 0 0 1 32-32Z"
			/>
			<path d="M128 88a32 32 0 0 1 32-32h72v144h-72a32 32 0 0 0-32 32 32 32 0 0 0-32-32H24V56h72a32 32 0 0 1 32 32v144M160 96h40M160 128h40M160 160h40" />
			<g className="cv-title-page">
				<path
					className="cv-title-paper"
					d="M128 88a32 32 0 0 1 32-32h72v144h-72a32 32 0 0 0-32 32Z"
				/>
				<g className="cv-title-print">
					<path
						className="cv-title-tone"
						d="M232 56v144h-72a32 32 0 0 0-32 32V88a32 32 0 0 1 32-32Z"
					/>
					<path d="M160 96h40M160 128h40M160 160h40" />
				</g>
			</g>
		</>
	),
	// The wrench turns around the bolt in its jaw.
	skills: (
		<g className="cv-title-wrench" fill="currentColor" stroke="none">
			<path
				className="cv-title-tone"
				d="M224 96a64 64 0 0 1-94.94 56L73 217a24 24 0 0 1-34-34l65-56.06a64 64 0 0 1 80-90.29L144 80l5.66 26.34L176 112l43.35-40A63.8 63.8 0 0 1 224 96"
			/>
			<path d="M226.76 69a8 8 0 0 0-12.84-2.88l-40.3 37.19l-17.23-3.7l-3.7-17.23l37.19-40.3A8 8 0 0 0 187 29.24A72 72 0 0 0 88 96a72.3 72.3 0 0 0 6 28.94L33.79 177c-.15.12-.29.26-.43.39a32 32 0 0 0 45.26 45.26c.13-.13.27-.28.39-.42L131.06 162A72 72 0 0 0 232 96a71.6 71.6 0 0 0-5.24-27M160 152a56.14 56.14 0 0 1-27.07-7a8 8 0 0 0-9.92 1.77l-55.9 64.74a16 16 0 0 1-22.62-22.62L109.18 133a8 8 0 0 0 1.77-9.93a56 56 0 0 1 58.36-82.31l-31.2 33.81a8 8 0 0 0-1.94 7.1l5.66 26.33a8 8 0 0 0 6.14 6.14l26.35 5.66a8 8 0 0 0 7.1-1.94l33.81-31.2A56.06 56.06 0 0 1 160 152" />
		</g>
	),
	// The die rolls onto its next side.
	trivia: (
		<g className="cv-title-die">
			<rect
				className="cv-title-tone"
				x="40"
				y="40"
				width="176"
				height="176"
				rx="24"
			/>
			<rect x="40" y="40" width="176" height="176" rx="24" />
			<path
				className="cv-title-pips"
				d="M92 92h0M164 92h0M128 128h0M92 164h0M164 164h0"
			/>
		</g>
	),
	// The sticker is pressed onto the wall.
	wall: (
		<g className="cv-title-sticker" fill="currentColor" stroke="none">
			<path
				className="cv-title-tone"
				d="M216 136c-8 24-56 72-80 80v-32a48 48 0 0 1 48-48Z"
			/>
			<path d="M168 32H88a56.06 56.06 0 0 0-56 56v80a56.06 56.06 0 0 0 56 56h48a8 8 0 0 0 2.53-.41c26.23-8.75 76.31-58.83 85.06-85.06A8 8 0 0 0 224 136V88a56.06 56.06 0 0 0-56-56M48 168V88a40 40 0 0 1 40-40h80a40 40 0 0 1 40 40v40h-24a56.06 56.06 0 0 0-56 56v24H88a40 40 0 0 1-40-40m96 35.14V184a40 40 0 0 1 40-40h19.14C191 163.5 163.5 191 144 203.14" />
		</g>
	),
	// The tassel swings.
	education: (
		<>
			<path
				className="cv-title-tone"
				d="M216 113v53.2a8 8 0 0 1-2 5.3c-11.3 12.6-38.9 36.4-86 36.4s-74.7-23.8-86-36.4a8 8 0 0 1-2-5.3V113l88 47Z"
			/>
			<path d="M8 96 128 32l120 64-120 64ZM40 114v52.2a8 8 0 0 0 2 5.3c11.3 12.6 38.9 36.5 86 36.5s74.7-23.9 86-36.5a8 8 0 0 0 2-5.3V114" />
			<path className="cv-title-tassel" d="M128 96l56 29.9V240" />
		</>
	),
	// Both arms go up.
	accessibility: (
		<>
			<circle className="cv-title-tone" cx="128" cy="52" r="24" />
			<circle cx="128" cy="52" r="24" />
			<path className="cv-title-arm-left" d="M128 120Q84 118 44 100" />
			<path className="cv-title-arm-right" d="M128 120Q172 118 212 100" />
			<path d="M128 120v44M84 228l44-64 44 64" />
		</>
	),
	// The shackle opens and snaps shut.
	privacy: (
		<>
			<rect
				className="cv-title-tone"
				x="40"
				y="88"
				width="176"
				height="128"
				rx="8"
			/>
			<path className="cv-title-shackle" d="M88 88V56a40 40 0 0 1 80 0v32" />
			<rect x="40" y="88" width="176" height="128" rx="8" />
			<path className="cv-title-pips" d="M128 152h0" />
		</>
	),
	// Two bubbles rise.
	experience: (
		<>
			<path
				className="cv-title-tone"
				d="M208 216H48a8 8 0 0 1-6.9-12.1l30.5-50.8c13.2-2.5 32-1.4 56.4 10.9 32.2 16.3 54.7 12.9 67.5 7.7l19.3 32.2A8 8 0 0 1 208 216"
			/>
			<path d="M88 32h80M104 32v67.1a8 8 0 0 1-1.1 4.1L41.1 203.9A8 8 0 0 0 48 216h160a8 8 0 0 0 6.9-12.1l-61.8-100.7a8 8 0 0 1-1.1-4.1V32M71.6 153.1c13.2-2.5 32-1.4 56.4 10.9 32.2 16.3 54.7 12.9 67.5 7.7" />
			<path className="cv-title-bubbles" d="M116 190h0M144 196h0" />
		</>
	),
	// The disc shines for a moment.
	awards: (
		<>
			<circle className="cv-title-tone cv-title-glow" cx="128" cy="96" r="48" />
			<path d="M176 163.8V240l-48-24-48 24v-76.2" />
			<circle cx="128" cy="96" r="80" />
			<circle cx="128" cy="96" r="48" />
		</>
	),
	// The bulb lights up.
	patents: (
		<>
			<path
				className="cv-title-tone cv-title-glow"
				d="M208 104a79.9 79.9 0 0 1-30.6 62.9A24.3 24.3 0 0 0 168 186v6a8 8 0 0 1-8 8H96a8 8 0 0 1-8-8v-6a24.1 24.1 0 0 0-9.3-19A79.9 79.9 0 0 1 48 104.4C47.8 61.1 82.7 25 126.1 24A80 80 0 0 1 208 104"
			/>
			<path d="M88 232h80M208 104a79.9 79.9 0 0 1-30.6 62.9A24.3 24.3 0 0 0 168 186v6a8 8 0 0 1-8 8H96a8 8 0 0 1-8-8v-6a24.1 24.1 0 0 0-9.3-19A79.9 79.9 0 0 1 48 104.4C47.8 61.1 82.7 25 126.1 24A80 80 0 0 1 208 104M136 56c20.3 3.4 36.6 19.7 40 40" />
		</>
	),
	// The brackets open.
	copyrights: (
		<>
			<path className="cv-title-tone" d="m240 128-48 40H64l-48-40 48-40h128Z" />
			<path className="cv-title-open" d="M64 88 16 128l48 40" />
			<path className="cv-title-close" d="m192 88 48 40-48 40" />
			<path d="M160 40 96 216" />
		</>
	),
};

export type SectionIcon = keyof typeof icons;

/** Longer than any of the motions, so that leaving never cuts one off. */
const PLAY_MS = 900;

/** The sign of a section, for its title and for the contents. */
export function TitleIcon({ icon }: { icon: SectionIcon }) {
	return (
		<svg className="cv-title-icon" viewBox="0 0 256 256" aria-hidden="true">
			{icons[icon]}
		</svg>
	);
}

/** A section heading. Its icon moves once on hover or tap. */
export function SectionTitle({
	icon,
	children,
}: {
	icon: SectionIcon;
	children: ReactNode;
}) {
	const [isPlaying, setIsPlaying] = useState(false);
	const timeout = useRef<number | undefined>(undefined);

	useEffect(() => () => window.clearTimeout(timeout.current), []);

	const play = () => {
		if (isPlaying) return;
		setIsPlaying(true);
		timeout.current = window.setTimeout(() => setIsPlaying(false), PLAY_MS);
	};

	return (
		<h2
			className="cv-section-title"
			data-playing={isPlaying || undefined}
			onPointerEnter={(event) => event.pointerType === "mouse" && play()}
			onPointerDown={(event) => event.pointerType !== "mouse" && play()}
		>
			<TitleIcon icon={icon} />
			{children}
		</h2>
	);
}
