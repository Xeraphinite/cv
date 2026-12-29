"use client";

import { sounds, type SoundName } from "cuelume";
import { type ReactNode, useEffect } from "react";
import { mixWithOthers, playCue, playSoftly, warmSpeaker } from "@/lib/sound";

const INTERACTIVE_SELECTOR =
	'a[href], button, input, select, textarea, [role="button"], [role="link"], [role="menuitem"], [role="radio"], [role="slider"], [role="switch"], [role="tab"]';
/** Sweeping over a row of names should sound like a few ticks, not a rattle. */
const HOVER_PAUSE_MS = 120;
const soundNames = new Set<string>(sounds);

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

/** Gives every press its sound. How loud it is stands in `lib/volume.ts`. */
export function InteractionSoundProvider({
	children,
}: {
	children: ReactNode;
}) {
	useEffect(() => {
		mixWithOthers();
		const warming = window.setTimeout(warmSpeaker, 1200);

		const handlePointerDown = (event: PointerEvent) => {
			if (event.button !== 0) return;
			const target = getInteractiveTarget(event);
			if (target) playCue(getCue(target));
		};

		const handleKeyboardActivation = (event: MouseEvent) => {
			if (event.detail !== 0) return;
			const target = getInteractiveTarget(event);
			if (target) playCue(getCue(target));
		};

		// A model is picked up with a press and let go with another sound.
		const handlePointerUp = (event: PointerEvent) => {
			if (getInteractiveTarget(event)?.matches('[role="slider"]'))
				playCue("release");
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
			window.clearTimeout(warming);
			document.removeEventListener("pointerdown", handlePointerDown, true);
			document.removeEventListener("pointerup", handlePointerUp, true);
			document.removeEventListener("pointerover", handleHover, true);
			document.removeEventListener("click", handleKeyboardActivation, true);
		};
	}, []);

	return children;
}
