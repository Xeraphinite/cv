"use client";

import { useEffect } from "react";
import { showSiteIcon } from "@/lib/site-icon";
import { ReadingTip, useVoice } from "./voice";

const petalAngles = [-10, 62, 134, 206, 278];

/**
 * A name that says itself, for About MDX:
 * `<SpokenName reading="/…/" audio="/audio/name.txt">Name</SpokenName>`.
 * It looks like the other words with a sign. Pointing at it shows the reading.
 * Pressing it plays the recording.
 */
export function SpokenName({
	audio,
	children,
	reading,
}: {
	audio: string;
	children: string;
	reading: string;
}) {
	const { isSpeaking, lang, part, voice } = useVoice(audio);
	const isPlaying = part !== undefined;

	// Seraph: the keycap in the tab gets a halo while the name is spoken.
	useEffect(() => {
		if (!isPlaying) return;
		showSiteIcon("seraph");
		return () => showSiteIcon(document.hidden ? "asleep" : "awake");
	}, [isPlaying]);

	return (
		<ReadingTip
			reading={reading}
			speaks={lang}
			isPlaying={isPlaying}
			stays={isSpeaking}
		>
			<span
				{...voice}
				className="cv-spoken-name cv-word cv-locale-sans font-medium"
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					{/* The flower that Saya of Arcaea has for a right eye: five pointed petals around a hard, jagged centre. */}
					<g className="cv-spoken-flower" fill="currentColor">
						{petalAngles.map((angle) => (
							<g key={angle} transform={`rotate(${angle} 12 12)`}>
								<path
									className="cv-spoken-petal"
									d="M12 9.2C10 7.8 8.6 6.4 8.6 4.8 8.6 2.9 10.9 1.9 12 .2 13.1 1.9 15.4 2.9 15.4 4.8 15.4 6.4 14 7.8 12 9.2Z"
								/>
							</g>
						))}
						<path d="M13.67 8.58L13.55 11.18L15.76 12.53L13.26 13.22L12.66 15.74L11.23 13.57L8.64 13.78L10.27 11.76L9.27 9.36L11.7 10.28Z" />
					</g>
				</svg>
				{children}
			</span>
		</ReadingTip>
	);
}
