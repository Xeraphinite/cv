"use client";

import { useEffect, useRef, useState } from "react";
import { showSiteIcon } from "@/lib/site-icon";

const TAP_DURATION_MS = 2600;
const petalAngles = [-10, 62, 134, 206, 278];

/**
 * A name that says itself, for About MDX:
 * `<SpokenName reading="/…/" audio="/audio/name.txt">Name</SpokenName>`.
 * The recording is a data URL in a text file. Download managers take over
 * requests for sound files, and the name would stay silent.
 * It is not a <button>, which Safari's Reader leaves out of the sentence.
 * It looks like the other words with a sign. Pointing at it shows the reading above. Pressing it plays the recording.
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
	const recording = useRef<Promise<string> | null>(null);
	const player = useRef<HTMLAudioElement | null>(null);
	const timeout = useRef<number | undefined>(undefined);
	const [isTapped, setIsTapped] = useState(false);
	const [isPlaying, setIsPlaying] = useState(false);

	useEffect(
		() => () => {
			window.clearTimeout(timeout.current);
			player.current?.pause();
		},
		[],
	);

	// Seraph: the keycap in the tab gets a halo while the name is spoken.
	useEffect(() => {
		if (!isPlaying) return;
		showSiteIcon("seraph");
		return () => showSiteIcon(document.hidden ? "asleep" : "awake");
	}, [isPlaying]);

	/** Fetches the recording once, when someone is about to ask for it. */
	const load = () => {
		recording.current ??= fetch(audio).then((response) =>
			response.ok ? response.text() : Promise.reject(response.status),
		);
		recording.current.catch(() => {
			recording.current = null;
		});
		return recording.current;
	};

	const speak = async () => {
		window.clearTimeout(timeout.current);
		setIsTapped(true);
		timeout.current = window.setTimeout(
			() => setIsTapped(false),
			TAP_DURATION_MS,
		);

		try {
			const source = await load();
			player.current ??= new Audio(source);
			player.current.onended = () => setIsPlaying(false);
			player.current.currentTime = 0;
			setIsPlaying(true);
			await player.current.play();
		} catch {
			setIsPlaying(false);
		}
	};

	return (
		<span
			role="button"
			tabIndex={0}
			className="cv-spoken-name cv-word cv-locale-sans font-medium"
			data-active={isTapped || undefined}
			data-playing={isPlaying || undefined}
			data-sound-ignore
			onPointerEnter={load}
			onClick={speak}
			onKeyDown={(event) => {
				if (event.key !== "Enter" && event.key !== " ") return;
				event.preventDefault();
				speak();
			}}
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
			<span className="cv-spoken-reading">{reading}</span>
		</span>
	);
}
