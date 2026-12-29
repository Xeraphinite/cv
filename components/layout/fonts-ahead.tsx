"use client";

import { useEffect } from "react";

/** One letter fetches a whole file. The last three are in `code-fonts.ts`. */
const FACES = [
	{ family: "Spectral", weight: 600, style: "normal", letter: "a" },
	{ family: "Spectral", weight: 400, style: "italic", letter: "a" },
	{ family: "Zen Old Mincho", weight: 700, style: "normal", letter: "日" },
	{ family: "Maple Mono", weight: 400, style: "normal", letter: "a" },
	{ family: "KaTeX_Main", weight: 400, style: "normal", letter: "0" },
	{ family: "KaTeX_Math", weight: 400, style: "italic", letter: "E" },
];

/** Fetches the faces that `text` needs, by setting it once where nobody sees it. */
async function fetchFaces(text: Record<string, string>) {
	const sheet = document.createElement("div");
	sheet.className = "cv-fonts-ahead cv-locale-sans";
	sheet.ariaHidden = "true";
	for (const [weight, characters] of Object.entries(text)) {
		const line = document.createElement("span");
		line.style.fontWeight = weight;
		line.textContent = characters;
		sheet.append(line);
	}
	for (const { family, weight, style, letter } of FACES) {
		const line = document.createElement("span");
		line.style.font = `${style} ${weight} 1em "${family}"`;
		line.textContent = letter;
		sheet.append(line);
	}
	document.body.append(sheet);
	// The layout asks for the files, and only then is there something to wait for.
	sheet.getBoundingClientRect();
	await document.fonts.ready;
	sheet.remove();
}

/**
 * The next page has characters and weights that this one lacks. When their
 * files arrive during the page change, the picture stands still until they are
 * there, or every line is set again while it fades in. So they come while the
 * reader reads, or with the pointer on a link where every byte counts. `text`
 * is what all pages set in the sans face, by weight (`pnpm fonts:ahead`).
 */
export function FontsAhead({ text }: { text: Record<string, string> }) {
	useEffect(() => {
		let isAsked = false;
		const ask = () => {
			if (isAsked) return;
			isAsked = true;
			fetchFaces(text).catch(() => {});
		};
		const askForLink = (event: Event) => {
			if (
				event.target instanceof Element &&
				event.target.closest('a[href^="/"]')
			)
				ask();
		};
		document.addEventListener("pointerover", askForLink, { passive: true });
		document.addEventListener("focusin", askForLink);

		const { connection } = navigator as Navigator & {
			connection?: { saveData?: boolean; effectiveType?: string };
		};
		const isCostly =
			connection?.saveData || (connection?.effectiveType ?? "4g") !== "4g";
		let timeout: number | undefined;
		const wait = () => {
			timeout = window.setTimeout(() => {
				if ("requestIdleCallback" in window)
					window.requestIdleCallback(ask, { timeout: 2000 });
				else ask();
			}, 600);
		};
		if (!isCostly) {
			if (document.readyState === "complete") wait();
			else window.addEventListener("load", wait, { once: true });
		}
		return () => {
			window.clearTimeout(timeout);
			window.removeEventListener("load", wait);
			document.removeEventListener("pointerover", askForLink);
			document.removeEventListener("focusin", askForLink);
		};
	}, [text]);

	return null;
}
