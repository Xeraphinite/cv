import { COLORS, type Color } from "./post";

/** The same pens on dark paper, where ink is white and the others are lighter. */
const NIGHT = [
	"#efece4",
	"#ff5a6c",
	"#ff8c42",
	"#ffd840",
	"#34d987",
	"#43d5f2",
	"#74a2ff",
	"#b388ff",
	"#ff7cbb",
] as const;

/** The paper of the stickers. `--sheet` in board.css has the same two. */
const PAPERS = { day: "#ffffff", night: "#2d2c2b" } as const;
export const paperOf = (isDark: boolean) =>
	isDark ? PAPERS.night : PAPERS.day;

/** A colour of the visitor's own has to stand out this much. */
const LEAST_CONTRAST = { day: 1.45, night: 2.4 } as const;

const channels = (hex: string) =>
	[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

const brightness = (rgb: readonly number[]) => {
	const [r, g, b] = rgb.map((value) => {
		const share = value / 255;
		return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: number, b: number) =>
	(Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** White that somebody chose by night would be gone by day, and black by night. */
function legible(hex: string, isDark: boolean) {
	const paper = brightness(channels(paperOf(isDark)));
	const least = LEAST_CONTRAST[isDark ? "night" : "day"];
	const end = isDark ? 255 : 0;
	const from = channels(hex);
	for (let share = 0; share <= 1; share += 0.05) {
		const mixed = from.map((value) => value + (end - value) * share);
		if (contrast(brightness(mixed), paper) >= least)
			return `rgb(${mixed.map(Math.round).join(" ")})`;
	}
	return hex;
}

const seen = new Map<string, string>();

/** A colour as it is printed on the paper of the day or of the night. */
export function inkOn(color: Color, isDark: boolean) {
	if (typeof color === "number") return (isDark ? NIGHT : COLORS)[color];
	const key = `${color}${isDark}`;
	let ink = seen.get(key);
	if (!ink) {
		ink = legible(color, isDark);
		seen.set(key, ink);
	}
	return ink;
}
