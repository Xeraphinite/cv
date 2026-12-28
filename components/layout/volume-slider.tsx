"use client";

import { useTranslations } from "next-intl";
import {
	type KeyboardEvent,
	type PointerEvent,
	useEffect,
	useRef,
} from "react";
import { playCue } from "@/lib/sound";
import {
	NOTCHES,
	setVolume,
	useVolume,
	volumeNow,
	watchVolume,
} from "@/lib/volume";

/** The bar is never narrower than its grip, in pixels. */
const LEAST = 32;
/** A press this close to the end of the bar takes it, and it does not jump. */
const REACH = 22;
/** How soon the bar has caught up with a jump, in milliseconds. */
const SETTLE = 70;
/** Pulled over its end the bar gives way by up to so many pixels. */
const GIVE = 9;
/** A notch keeps the bar until the finger is so far away, in notches. */
const HOLD = 0.55;
/** How much of the way to the finger the bar leans out of its notch. */
const LEAN = 0.6;
const marks = Array.from({ length: NOTCHES + 1 }, (_, index) => index);

const KEYS: Record<string, number> = {
	ArrowRight: 0.1,
	ArrowUp: 0.1,
	ArrowLeft: -0.1,
	ArrowDown: -0.1,
	PageUp: 0.2,
	PageDown: -0.2,
	Home: -1,
	End: 1,
};

/** The loudspeaker. Its waves come out one by one, and silence crosses it. */
function Loudspeaker() {
	return (
		<svg viewBox="0 0 24 24" className="cv-volume-sign" aria-hidden="true">
			<path d="M4.5 9.5h2.6L11.5 6v12l-4.4-3.5H4.5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
			<path className="cv-volume-near" d="M14.6 9.4a3.7 3.7 0 0 1 0 5.2" />
			<path className="cv-volume-far" d="M17.2 6.8a7.35 7.35 0 0 1 0 10.4" />
			<path
				className="cv-volume-cross"
				pathLength="1"
				d="m15.2 9.7 4.6 4.6M19.8 9.7l-4.6 4.6"
			/>
		</svg>
	);
}

/**
 * How loud everything is, in notches that hold the bar like a magnet. Near one it
 * hardly leans towards the finger, then it lets go and glides to the next, with
 * a tick. It gives way a little when it is pulled over its end. A press on the
 * loudspeaker makes the site silent, and another one brings the sound back.
 */
export function VolumeSlider() {
	const t = useTranslations("footer");
	const volume = useVolume();
	const percent = Math.round(volume * 100);
	const place = useRef<HTMLDivElement>(null);
	/** What the bar still has to catch up with, and how far it is pulled over. */
	const lag = useRef(0);
	const lean = useRef(0);
	const pull = useRef({ now: 0, goal: 0, speed: 0 });
	const drag = useRef<{ offset: number; moved: boolean }>(undefined);
	const beforeSilence = useRef(0.7);
	const wake = useRef(() => {});

	useEffect(() => {
		const surface = place.current;
		if (!surface) return;
		const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)");
		let frame = 0;
		let last = 0;

		const paint = (time: number) => {
			const step = Math.min(32, time - last || 16);
			last = time;
			const over = pull.current;
			if (isCalm.matches) {
				lag.current = 0;
				lean.current = 0;
				over.now = 0;
				over.speed = 0;
			} else {
				lag.current *= Math.exp(-step / SETTLE);
				// A spring that swings back past its place once, and only just.
				for (let part = 0; part < 4; part++) {
					const dt = step / 4000;
					over.speed += ((over.goal - over.now) * 900 - over.speed * 38) * dt;
					over.now += over.speed * dt;
				}
			}
			const rests =
				Math.abs(lag.current) < 0.0005 &&
				Math.abs(over.goal - over.now) < 0.02 &&
				Math.abs(over.speed) < 1;
			if (rests) {
				lag.current = 0;
				over.now = over.goal;
				over.speed = 0;
			}
			const { style } = surface;
			style.setProperty(
				"--volume",
				`${volumeNow() + lean.current + lag.current}`,
			);
			style.setProperty("--pull", `${over.now}`);
			frame = rests ? 0 : requestAnimationFrame(paint);
		};
		wake.current = () => {
			if (frame) return;
			last = 0;
			frame = requestAnimationFrame(paint);
		};
		wake.current();
		const unwatch = watchVolume(() => wake.current());
		return () => {
			unwatch();
			cancelAnimationFrame(frame);
		};
	}, []);

	/** Goes to the notch at `value`, and leans from there towards the finger. */
	const go = (value: number, finger?: number) => {
		const from = volumeNow();
		const shown = from + lean.current;
		setVolume(value);
		const to = volumeNow();
		if (finger === undefined) lean.current = 0;
		else {
			const away = Math.max(-HOLD, Math.min(HOLD, (finger - to) * NOTCHES));
			// Next to nothing at first, and most of it just before it lets go.
			lean.current = (LEAN * away * (away / HOLD) ** 2) / NOTCHES;
		}
		if (from !== to || !drag.current) lag.current += shown - to - lean.current;
		if (from !== to) playCue("tick");
		wake.current();
	};

	const toggleSilence = () => {
		const now = volumeNow();
		if (now) beforeSilence.current = now;
		go(now ? 0 : beforeSilence.current);
		playCue("ready");
	};

	const placeOf = (event: PointerEvent<HTMLElement>) => {
		const box = event.currentTarget.getBoundingClientRect();
		return { x: event.clientX - box.left, width: box.width };
	};

	const onPointerDown = (event: PointerEvent<HTMLElement>) => {
		if (event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		const { x, width } = placeOf(event);
		const end = LEAST + volumeNow() * (width - LEAST);
		const isTaken = Math.abs(x - end) < REACH;
		drag.current = { offset: isTaken ? x - end : 0, moved: false };
		if (!isTaken) go((x - LEAST) / (width - LEAST));
	};

	const onPointerMove = (event: PointerEvent<HTMLElement>) => {
		const held = drag.current;
		if (!held) return;
		const { x, width } = placeOf(event);
		const end = x - held.offset;
		if (!held.moved && Math.abs(event.movementX) < 1) return;
		held.moved = true;
		const finger = Math.min(1, Math.max(0, (end - LEAST) / (width - LEAST)));
		const now = volumeNow();
		const isHeld = Math.abs(finger - now) * NOTCHES < HOLD;
		go(isHeld ? now : finger, finger);
		const over = Math.min(0, end - LEAST) + Math.max(0, end - width);
		// The further it is pulled, the less it gives.
		pull.current.goal =
			Math.sign(over) * GIVE * (1 - 1 / (Math.abs(over) / 60 + 1));
		wake.current();
	};

	const letGo = (event: PointerEvent<HTMLElement>) => {
		const held = drag.current;
		if (!held) return;
		drag.current = undefined;
		pull.current.goal = 0;
		go(volumeNow());
		if (event.type === "pointerup") playCue("ready");
	};

	const onKeyDown = (event: KeyboardEvent) => {
		const step = KEYS[event.key];
		if (!step) return;
		event.preventDefault();
		go(volumeNow() + step);
	};

	return (
		<div ref={place} className="space-y-1.5">
			<div className="cv-label flex items-center gap-1.5 px-0.5 text-foreground/80 text-sm">
				<button
					type="button"
					className="cv-volume-mute"
					aria-label={t("muted")}
					aria-pressed={!percent}
					data-sound-ignore
					onClick={toggleSilence}
				>
					<Loudspeaker />
				</button>
				<span id="cv-volume-label">{t("volume")}</span>
				<span className="ml-auto tabular-nums" aria-hidden="true">
					{percent ? `${percent}%` : t("muted")}
				</span>
			</div>
			<div
				className="cv-volume"
				role="slider"
				tabIndex={0}
				aria-labelledby="cv-volume-label"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={percent}
				aria-valuetext={percent ? `${percent}%` : t("muted")}
				data-sound-ignore
				onKeyDown={onKeyDown}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={letGo}
				onPointerCancel={letGo}
			>
				<div className="cv-volume-track">
					<div className="cv-volume-bar" />
					<div className="cv-volume-marks" aria-hidden="true">
						{marks.map((mark) => (
							<span key={mark} />
						))}
					</div>
					<div className="cv-volume-grip" />
				</div>
			</div>
		</div>
	);
}
