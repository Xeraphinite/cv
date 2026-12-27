"use client";

import {
	play,
	setEnabled as setCuelumeEnabled,
	setVolume,
	sounds,
	type SoundName,
} from "cuelume";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { playSoftly } from "@/lib/sound";

const STORAGE_KEY = "minimal-cv-preferences-v1";
const INTERACTIVE_SELECTOR =
	'a[href], button, input, select, textarea, [role="button"], [role="link"], [role="menuitem"], [role="radio"], [role="slider"], [role="switch"], [role="tab"]';
/** Sweeping over a row of names should sound like a few ticks, not a rattle. */
const HOVER_PAUSE_MS = 120;
const soundNames = new Set<string>(sounds);

interface StoredPreferences {
	soundEnabled?: boolean;
}

interface SoundPreferencesContextValue {
	soundEnabled: boolean;
	setSoundEnabled: (enabled: boolean) => void;
}

const SoundPreferencesContext =
	createContext<SoundPreferencesContextValue | null>(null);

function getInteractiveTarget(event: Event) {
	if (!(event.target instanceof Element)) return null;

	const target = event.target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
	if (
		!target ||
		target.matches(":disabled") ||
		target.getAttribute("aria-disabled") === "true" ||
		target.closest("[data-sound-ignore]")
	) {
		return null;
	}

	return target;
}

const asSound = (name?: string) =>
	name && soundNames.has(name) ? (name as SoundName) : undefined;

/** A page of the site turns like paper, and a place on this page ticks. */
function getCue(target: HTMLElement): SoundName {
	const requested = asSound(target.dataset.sound);
	if (requested) return requested;
	if (target instanceof HTMLAnchorElement) {
		if (target.download) return "droplet";
		if (target.origin === window.location.origin)
			return target.hash && target.pathname === window.location.pathname
				? "tick"
				: "page";
	}
	return "press";
}

export function InteractionSoundProvider({
	children,
}: {
	children: ReactNode;
}) {
	const [soundEnabled, setSoundEnabledState] = useState(true);

	useEffect(() => {
		setVolume(0.22);

		try {
			const saved = window.localStorage.getItem(STORAGE_KEY);
			const preferences = saved
				? (JSON.parse(saved) as StoredPreferences)
				: null;
			const enabled = preferences?.soundEnabled ?? true;
			setSoundEnabledState(enabled);
			setCuelumeEnabled(enabled);
		} catch {
			setCuelumeEnabled(true);
		}
	}, []);

	useEffect(() => {
		const handlePointerDown = (event: PointerEvent) => {
			if (event.button !== 0) return;
			const target = getInteractiveTarget(event);
			if (target) play(getCue(target));
		};

		const handleKeyboardActivation = (event: MouseEvent) => {
			if (event.detail !== 0) return;
			const target = getInteractiveTarget(event);
			if (target) play(getCue(target));
		};

		// A model is picked up with a press and let go with another sound.
		const handlePointerUp = (event: PointerEvent) => {
			if (getInteractiveTarget(event)?.matches('[role="slider"]'))
				play("release");
		};

		let hovered: Element | null = null;
		let last = 0;
		const handleHover = (event: PointerEvent) => {
			if (event.pointerType !== "mouse" || !(event.target instanceof Element))
				return;
			const target = event.target.closest<HTMLElement>("[data-hover-sound]");
			if (target === hovered) return;
			hovered = target;
			const name = asSound(target?.dataset.hoverSound);
			if (!name || event.timeStamp - last < HOVER_PAUSE_MS) return;
			last = event.timeStamp;
			playSoftly(name);
		};

		document.addEventListener("pointerdown", handlePointerDown, true);
		document.addEventListener("pointerup", handlePointerUp, true);
		document.addEventListener("pointerover", handleHover, true);
		document.addEventListener("click", handleKeyboardActivation, true);

		return () => {
			document.removeEventListener("pointerdown", handlePointerDown, true);
			document.removeEventListener("pointerup", handlePointerUp, true);
			document.removeEventListener("pointerover", handleHover, true);
			document.removeEventListener("click", handleKeyboardActivation, true);
		};
	}, []);

	const setSoundEnabled = useCallback((enabled: boolean) => {
		setSoundEnabledState(enabled);
		setCuelumeEnabled(enabled);

		try {
			window.localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({ soundEnabled: enabled } satisfies StoredPreferences),
			);
		} catch {
			// Sound still works for this visit when storage is unavailable.
		}

		if (enabled) play("ready", { volume: 0.55 });
	}, []);

	const value = useMemo(
		() => ({ soundEnabled, setSoundEnabled }),
		[soundEnabled, setSoundEnabled],
	);

	return (
		<SoundPreferencesContext.Provider value={value}>
			{children}
		</SoundPreferencesContext.Provider>
	);
}

export function useSoundPreferences() {
	const context = useContext(SoundPreferencesContext);
	if (!context) {
		throw new Error(
			"useSoundPreferences must be used within InteractionSoundProvider",
		);
	}
	return context;
}
