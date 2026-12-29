const SLICE =
	/font-family:\s*["']([^"']+)["'][^}]*?src:\s*url\(([^)]+)\)[^}]*?unicode-range:\s*([^;}]+)/g;

const asked = new Map<string, Promise<void>>();

async function read(list: string) {
	const base = new URL(list, window.location.href);
	const response = await fetch(base);
	if (!response.ok) throw new Error(`${list}: ${response.status}`);
	for (const [, family, file, unicodeRange] of (await response.text()).matchAll(
		SLICE,
	))
		document.fonts.add(
			new FontFace(family, `url(${new URL(file, base)}) format("woff2")`, {
				display: "swap",
				unicodeRange,
			}),
		);
}

/**
 * Declares the regular faces of a stylesheet that is made of slices, once for
 * the whole visit. As a stylesheet it would make the browser read every font of
 * the page again, when it comes and once more when it goes.
 */
export function addFaces(list: string) {
	const reading = asked.get(list) ?? read(list);
	asked.set(list, reading);
	reading.catch(() => asked.delete(list));
}
