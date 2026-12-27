"use client";

import { useEffect, useRef, useState } from "react";

const TAP_DURATION_MS = 2600;

/**
 * A name that says itself, for About MDX:
 * `<SpokenName reading="/…/" audio="/audio/name.txt">Name</SpokenName>`.
 * The recording is a data URL in a text file. Download managers take over
 * requests for sound files, and the name would stay silent.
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
		<button
			type="button"
			className="cv-spoken-name cv-word cv-locale-sans font-medium"
			data-active={isTapped || undefined}
			data-playing={isPlaying || undefined}
			data-sound-ignore
			onPointerEnter={load}
			onClick={speak}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path
					fill="currentColor"
					d="M11.6 3.3c.9-.7 2.2-.1 2.2 1.1v15.2c0 1.2-1.3 1.8-2.2 1.1L6.9 17H4.2A2.2 2.2 0 0 1 2 14.8V9.2A2.2 2.2 0 0 1 4.2 7h2.7z"
				/>
				<path className="cv-spoken-wave" d="M17 9.2a4 4 0 0 1 0 5.6" />
				<path className="cv-spoken-wave" d="M19.6 6.4a8 8 0 0 1 0 11.2" />
			</svg>
			{children}
			<span className="cv-spoken-reading">{reading}</span>
		</button>
	);
}
