"use client";

import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";

const TAP_DURATION_MS = 2600;
/** Between two readings of one name, in milliseconds. */
const PAUSE_MS = 180;

const recordings = new Map<string, Promise<string>>();
/** Ends the last name and puts its reading away, so that only one speaks. */
let hush: (() => void) | undefined;

/**
 * Fetches a recording once. It is a data URL in a text file: download managers
 * take over requests for sound files, and the name would stay silent.
 */
function load(address: string) {
	let recording = recordings.get(address);
	if (!recording) {
		recording = fetch(address).then((response) =>
			response.ok ? response.text() : Promise.reject(response.status),
		);
		recording.catch(() => recordings.delete(address));
		recordings.set(address, recording);
	}
	return recording;
}

/**
 * Zundamon says a name. `audio` holds the addresses of the recordings, with a
 * space between them, and they play one after the other. `part` counts them
 * while they sound. Spread `voice` on the element that is pressed. It must not
 * be a <button>, which Safari's Reader leaves out of the sentence.
 */
export function useVoice(audio: string) {
	const [isTapped, setIsTapped] = useState(false);
	const [part, setPart] = useState<number>();
	const timeout = useRef<number | undefined>(undefined);
	const stop = useRef<(() => void) | undefined>(undefined);
	const addresses = audio.split(" ");

	useEffect(
		() => () => {
			window.clearTimeout(timeout.current);
			stop.current?.();
		},
		[],
	);

	const prepare = () => {
		for (const address of addresses) load(address).catch(() => {});
	};

	const speak = async () => {
		hush?.();
		setIsTapped(true);
		timeout.current = window.setTimeout(
			() => setIsTapped(false),
			TAP_DURATION_MS,
		);

		// One player for all parts: Safari lets only the pressed one go on.
		const player = new Audio();
		let isOver = false;
		const end = () => {
			if (isOver) return;
			isOver = true;
			player.pause();
			setPart(undefined);
		};
		hush = () => {
			end();
			window.clearTimeout(timeout.current);
			setIsTapped(false);
		};
		stop.current = end;

		try {
			const sources = await Promise.all(addresses.map(load));
			for (const [index, source] of sources.entries()) {
				if (index) {
					await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
				}
				if (isOver) return;
				player.src = source;
				setPart(index);
				const ended = new Promise((resolve, reject) => {
					player.onended = resolve;
					player.onpause = resolve;
					player.onerror = reject;
				});
				await player.play();
				await ended;
			}
		} catch {
			// Without the recording, the reading is still there to be read.
		}
		end();
	};

	return {
		part,
		voice: {
			role: "button",
			tabIndex: 0,
			"data-active": isTapped || undefined,
			"data-playing": part === undefined ? undefined : true,
			"data-sound-ignore": true,
			onPointerEnter: prepare,
			onFocus: prepare,
			onClick: speak,
			onKeyDown: (event: KeyboardEvent) => {
				if (event.key !== "Enter" && event.key !== " ") return;
				event.preventDefault();
				speak();
			},
		},
	};
}

const pod =
	"M-.7.9C1.9-.3 4.9-.1 6.7 1.4 7.9 2.4 8.7 3.6 9.2 5L7.3 6.3C5.6 5.4 3.9 5.4 2.4 4.6.8 3.7-.3 2.5-.7.9Z";
const beans =
	"M1.12 2a0.98 0.98 0 1 0 1.96 0a0.98 0.98 0 1 0 -1.96 0ZM3.62 2.7a0.98 0.98 0 1 0 1.96 0a0.98 0.98 0 1 0 -1.96 0ZM5.98 4.1a0.92 0.92 0 1 0 1.84 0a0.92 0.92 0 1 0 -1.84 0Z";
const strand =
	"M3.2 10.4C1.1 12 0 14.1.1 16.5.2 18.2.9 19.4 2.2 20.2 1.5 18.5 1.3 16.9 1.5 15.2 1.7 13.4 2.3 11.9 3.2 10.4Z";
const reflected = "matrix(-1 0 0 1 24 0)";

/**
 * Zundamon, who says the names, as a sign like the others: one ink, with the
 * details cut out. The proportions are those of the official small figure
 * (zunko.jp, zunmon001): pea pods that stand out like the ears of a hare, one
 * pointed lock in the middle and thin strands at the sides. She stands before
 * the reading, and her mouth moves while the name sounds.
 */
export function Zundamon() {
	const gap = useId();
	return (
		<svg viewBox="-1 -0.5 26 23" className="cv-zundamon" aria-hidden="true">
			<mask id={gap}>
				<path fill="#fff" d="M-1-1H25V23H-1Z" />
				<g stroke="#000" strokeWidth="1.1" strokeLinejoin="round">
					<path d={pod} />
					<path d={pod} transform={reflected} />
					<path d={strand} />
					<path d={strand} transform={reflected} />
				</g>
			</mask>
			<g fill="currentColor" fillRule="evenodd">
				<path d={pod + beans + strand} />
				<path d={pod + beans + strand} transform={reflected} />
				<path
					mask={`url(#${gap})`}
					d="M12 3.9C9.8 3.9 7.6 4.8 6 6.3 4 8.2 2.9 10.8 2.8 13.6 2.7 16 3.6 18.3 5.3 19.8 6.4 20.8 8 21.4 9.6 21.6 11.2 21.8 12.8 21.8 14.4 21.6 16 21.4 17.6 20.8 18.7 19.8 20.4 18.3 21.3 16 21.2 13.6 21.1 10.8 20 8.2 18 6.3 16.4 4.8 14.2 3.9 12 3.9ZM8.5 10.2C8.6 12.6 9.9 15 12 16.9 14.1 15 15.4 12.6 15.5 10.2 15.9 12 16.9 13.6 18.2 14.8 18.4 16.6 18 18.3 17.2 19.4 15.7 20.4 13.8 20.7 12 20.7S8.3 20.4 6.8 19.4C6 18.3 5.6 16.6 5.8 14.8 7.1 13.6 8.1 12 8.5 10.2Z"
				/>
				<path d="M7.15 16.6a1.35 1.9 0 1 0 2.7 0a1.35 1.9 0 1 0-2.7 0ZM7.5 15.85a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0ZM14.15 16.6a1.35 1.9 0 1 0 2.7 0a1.35 1.9 0 1 0-2.7 0ZM14.5 15.85a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0Z" />
				<path
					className="cv-zundamon-open"
					stroke="currentColor"
					strokeWidth="0.45"
					strokeLinejoin="round"
					d="M10.8 18.6C11.2 18.8 11.7 18.7 12 18.4 12.3 18.7 12.8 18.8 13.2 18.6 13 19.5 12.6 20 12 20S11 19.5 10.8 18.6Z"
				/>
			</g>
			<path
				className="cv-zundamon-shut"
				fill="none"
				stroke="currentColor"
				strokeWidth="0.6"
				strokeLinecap="round"
				strokeLinejoin="round"
				d="M10.7 18.6C11.1 19.1 11.7 19 12 18.5 12.3 19 12.9 19.1 13.3 18.6"
			/>
		</svg>
	);
}

/** A name in the sidebar that says itself. The reading stands to its right. */
export function VoicedName({
	audio,
	children,
	label,
	readings,
	className,
}: {
	audio: string;
	children: ReactNode;
	label: string;
	/** One for each recording. The first also shows while the name is pointed at. */
	readings: string[];
	className?: string;
}) {
	const { part, voice } = useVoice(audio);

	return (
		<span {...voice} className={cn("cv-voiced", className)} aria-label={label}>
			{children}
			<span
				className={cn(LEFT_OUT_OF_READER, "cv-voiced-side")}
				aria-hidden="true"
			>
				<Zundamon />
				{readings[part ?? 0]}
			</span>
		</span>
	);
}
