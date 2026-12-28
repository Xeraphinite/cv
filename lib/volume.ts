import { useSyncExternalStore } from "react";

const STORAGE_KEY = "minimal-cv-preferences-v1";
/** Where all sounds are as loud as they were measured (see `sound.ts`). */
const USUAL = 0.7;
/** The slider has so many notches after silence, and the usual place is one. */
export const NOTCHES = 10;
/** Moving the slider writes the choice down once, when the hand rests. */
const WRITE_DELAY_MS = 300;

interface StoredPreferences {
	volume?: number;
	/** From the time when sounds were only on or off. */
	soundEnabled?: boolean;
}

/** How far the slider is, from 0 to 1. The cues, the pen and the voice share it. */
let volume: number | undefined;
let timer: number | undefined;
const listeners = new Set<() => void>();

const toNotch = (value: number) =>
	Math.round(Math.min(1, Math.max(0, value)) * NOTCHES) / NOTCHES;

function readVolume() {
	try {
		const saved = JSON.parse(
			window.localStorage.getItem(STORAGE_KEY) ?? "{}",
		) as StoredPreferences;
		if (typeof saved.volume === "number") return toNotch(saved.volume);
		return saved.soundEnabled === false ? 0 : USUAL;
	} catch {
		return USUAL;
	}
}

export function volumeNow() {
	volume ??= readVolume();
	return volume;
}

export function setVolume(value: number) {
	const next = toNotch(value);
	if (next === volumeNow()) return;
	volume = next;
	for (const notify of listeners) notify();
	window.clearTimeout(timer);
	timer = window.setTimeout(() => {
		try {
			window.localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({ volume: next } satisfies StoredPreferences),
			);
		} catch {
			// The choice still holds for this visit when storage is unavailable.
		}
	}, WRITE_DELAY_MS);
}

export function watchVolume(notify: () => void) {
	listeners.add(notify);
	return () => {
		listeners.delete(notify);
	};
}

/** The ear hears ratios, so equal steps of the hand need a curve. */
export const gainNow = () => (volumeNow() / USUAL) ** 2;

export const useVolume = () =>
	useSyncExternalStore(watchVolume, volumeNow, () => USUAL);
