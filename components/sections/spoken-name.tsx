"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

const TAP_DURATION_MS = 2600;

/**
 * A name that says itself, for About MDX:
 * `<SpokenName reading="/…/" audio="/audio/name.mp3">Name</SpokenName>`.
 * Pointing at it shows the reading above. Pressing it plays the recording.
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

	const speak = () => {
		window.clearTimeout(timeout.current);
		setIsTapped(true);
		timeout.current = window.setTimeout(
			() => setIsTapped(false),
			TAP_DURATION_MS,
		);

		// Load the recording only when someone asks for it.
		if (!player.current) {
			player.current = new Audio(audio);
			player.current.onended = () => setIsPlaying(false);
		}
		player.current.currentTime = 0;
		setIsPlaying(true);
		player.current.play().catch(() => setIsPlaying(false));
	};

	return (
		<button
			type="button"
			className="cv-spoken-name"
			data-active={isTapped || undefined}
			data-playing={isPlaying || undefined}
			data-sound-ignore
			onClick={speak}
		>
			{children}
			<span className="cv-spoken-reading">
				<Icon icon="mingcute:volume-fill" aria-hidden="true" />
				{reading}
			</span>
		</button>
	);
}
