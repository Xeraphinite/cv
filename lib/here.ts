import type { Here } from "./guests";

/** Milliseconds between two reports of a page that is seen. */
const PERIOD = 60_000;
/** A page that is closed at once is no visit. */
const PATIENCE = 4000;

const listeners = new Set<() => void>();
let here: Here | undefined;
let timer = 0;
let asked = 0;

async function report() {
	asked = Date.now();
	try {
		const response = await fetch("/api/here", { method: "POST" });
		here = response.ok ? await response.json() : undefined;
	} catch {
		here = undefined;
	}
	for (const listener of listeners) listener();
}

/** Reports while the page is seen, and again when the visitor comes back to it. */
function tend() {
	window.clearTimeout(timer);
	if (document.hidden) return;
	const wait = asked ? Math.max(0, asked + PERIOD - Date.now()) : PATIENCE;
	timer = window.setTimeout(() => void report().then(tend), wait);
}

/** For `useSyncExternalStore`. The page holds two footers, and both hear the same. */
export function watchHere(listener: () => void) {
	listeners.add(listener);
	if (listeners.size === 1) {
		document.addEventListener("visibilitychange", tend);
		tend();
	}
	return () => {
		listeners.delete(listener);
		if (listeners.size) return;
		window.clearTimeout(timer);
		document.removeEventListener("visibilitychange", tend);
	};
}

export const hereNow = () => here;
