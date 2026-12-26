import { flushSync } from "react-dom";

/** Fades between themes instead of snapping, where the browser and reader allow it. */
export function fadeTheme(update: () => void) {
	if (
		!document.startViewTransition ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	) {
		update();
		return;
	}

	document.startViewTransition(() => flushSync(update));
}
