/*
 * Prints a colour picture with a few inks, dot by dot, on the same 4 by 4 screen
 * as the models. Also run by scripts/optimize-images.js, so keep it plain.
 */

type Rgb = readonly [number, number, number];

/** Paper first. A dot of paper stays clear, so the page shows through. */
const inks: readonly Rgb[] = [
	[255, 255, 255],
	[23, 22, 26],
	[36, 66, 184],
	[243, 163, 18],
	[252, 201, 174],
	[245, 138, 99],
	[20, 31, 102],
];
const screen = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** How the eye weighs red, green and blue. */
const weight: Rgb = [0.3, 0.59, 0.11];
/** Two inks far apart make a rough mix, so they are used only when it pays. */
const roughness = 0.03;

const apart = (a: Rgb, b: Rgb) =>
	weight.reduce((sum, w, i) => sum + w * (a[i] - b[i]) ** 2, 0);

const pairs = inks.flatMap((from, i) =>
	inks.slice(i).map((to) => {
		const step = to.map((value, k) => value - from[k]) as unknown as Rgb;
		const length = step.reduce((sum, value) => sum + value ** 2, 0) || 1;
		return { from, to, step, length, rough: apart(from, to) * roughness };
	}),
);

/** The two inks that mix to a colour best, and the share of the second. */
function mixFor(color: Rgb) {
	let least = Number.POSITIVE_INFINITY;
	let best = { from: inks[0], to: inks[0], share: 0 };
	for (const { from, to, step, length, rough } of pairs) {
		const along = step.reduce(
			(sum, value, i) => sum + value * (color[i] - from[i]),
			0,
		);
		const share =
			Math.round(Math.min(1, Math.max(0, along / length)) * 16) / 16;
		const mixed = step.map(
			(value, i) => from[i] + value * share,
		) as unknown as Rgb;
		const error = apart(mixed, color) + rough * share * (1 - share);
		if (error < least) {
			least = error;
			best = { from, to, share };
		}
	}
	return best;
}

/** Turns RGBA pixels into dots of ink, in place. */
export function printDots(
	pixels: Uint8Array | Uint8ClampedArray,
	width: number,
) {
	const known = new Map<number, ReturnType<typeof mixFor>>();
	for (let at = 0; at < pixels.length; at += 4) {
		// Colours this close print alike.
		const key =
			((pixels[at] >> 2) << 12) |
			((pixels[at + 1] >> 2) << 6) |
			(pixels[at + 2] >> 2);
		let mix = known.get(key);
		if (!mix) {
			mix = mixFor([pixels[at], pixels[at + 1], pixels[at + 2]]);
			known.set(key, mix);
		}
		const dot = at / 4;
		const threshold =
			(screen[(Math.floor(dot / width) % 4) * 4 + ((dot % width) % 4)] + 0.5) /
			16;
		const ink = mix.share > threshold ? mix.to : mix.from;
		pixels[at] = ink[0];
		pixels[at + 1] = ink[1];
		pixels[at + 2] = ink[2];
		pixels[at + 3] = ink === inks[0] ? 0 : 255;
	}
}
