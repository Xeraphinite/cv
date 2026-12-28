/**
 * What hangs on the message wall, as the browser and the server both know it.
 * A sheet is a square of 1000 by 1000 units with whole numbers.
 */
export const SHEET = 1000;
export const MAX_TEXT = 280;
export const MAX_NAME = 24;
/** Of a drawing as JSON. It holds some 15,000 points. */
export const MAX_DRAWING = 80_000;
const MAX_ITEMS = 600;

/** The first is ink. The rest are the bright ones of the owner's writing page. */
export const COLORS = [
	"#1a1a1a",
	"#f2263e",
	"#ff7417",
	"#ffd01a",
	"#12c26b",
	"#16c5e6",
	"#2a6fff",
	"#9146ff",
	"#ff4fa0",
] as const;

/** One of the `COLORS` by its place, or a colour of the visitor's own, "#rrggbb". */
export type Color = number | string;

/** The widths of the pen, in units of the sheet. */
export const PENS = [9, 16, 32] as const;

/** A line of the pen. `points` is what `packPoints` makes. */
export interface Line {
	pen: number;
	color: Color;
	points: string;
}

/** One of the ready-made stickers: its centre, its size and its turn in degrees. */
export interface Stamp {
	stamp: string;
	color: Color;
	x: number;
	y: number;
	size: number;
	turn: number;
}

export type Item = Line | Stamp;
export type Kind = "note" | "sticker";

/** A note holds text, and a sticker holds a drawing. */
export interface Draft {
	kind: Kind;
	name: string;
	text: string;
	items: Item[];
}

export interface Post extends Draft {
	id: number;
	/** When it was written, in ms. */
	at: number;
}

export const isStamp = (item: Item): item is Stamp => "stamp" in item;

/** A place on the sheet, and the pressure from 0 to 1. */
export type Point = readonly [x: number, y: number, pressure: number];

const DIGITS =
	"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
/** A line may leave the sheet a little. */
const OVER = 50;
const FIGURES = 5;

/** Five characters for each point: two for x, two for y, one for the pressure. */
export function packPoints(points: readonly Point[]) {
	const place = (value: number) => {
		const whole = Math.round(
			Math.min(SHEET + OVER, Math.max(-OVER, value)) + OVER,
		);
		return DIGITS[whole >> 6] + DIGITS[whole & 63];
	};
	return points
		.map(
			([x, y, pressure]) =>
				place(x) +
				place(y) +
				DIGITS[Math.round(Math.min(1, Math.max(0, pressure)) * 63)],
		)
		.join("");
}

export function unpackPoints(points: string): Point[] {
	const digit = (i: number) => DIGITS.indexOf(points[i]);
	const place = (i: number) => digit(i) * 64 + digit(i + 1) - OVER;
	return Array.from({ length: points.length / FIGURES }, (_, n) => {
		const i = n * FIGURES;
		return [place(i), place(i + 2), digit(i + 4) / 63];
	});
}

const whole = (value: unknown, low: number, high: number) =>
	Number.isInteger(value) &&
	(value as number) >= low &&
	(value as number) <= high;

/** One line without control characters, or with its line breaks if `breaks`. */
function clean(value: unknown, longest: number, breaks = false) {
	if (typeof value !== "string") return undefined;
	const text = value
		.normalize("NFC")
		.replace(/\r\n?/g, "\n")
		// Invisible characters could turn the text around or hide a part of it.
		.replace(
			/[\p{Cc}\p{Co}\p{Cs}\u200b\u2028-\u202e\u2060-\u206f\ufeff]/gu,
			(char) => (char === "\n" && breaks ? char : char === "\n" ? " " : ""),
		)
		// A tower of accents would run into the notes above.
		.replace(/(\p{M}{3})\p{M}+/gu, "$1")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
	return [...text].length <= longest ? text : undefined;
}

function readColor(value: unknown): Color | undefined {
	if (typeof value === "string")
		return /^#[0-9a-f]{6}$/.test(value) ? value : undefined;
	return whole(value, 0, COLORS.length - 1) ? (value as number) : undefined;
}

function readItem(value: unknown): Item | undefined {
	if (typeof value !== "object" || value === null) return undefined;
	const item = value as Partial<Line> & Partial<Stamp>;
	const color = readColor(item.color);
	if (color === undefined) return undefined;
	if (item.stamp !== undefined) {
		const { stamp, x, y, size, turn } = item;
		return typeof stamp === "string" &&
			/^[a-z]{1,12}$/.test(stamp) &&
			whole(x, -SHEET, 2 * SHEET) &&
			whole(y, -SHEET, 2 * SHEET) &&
			whole(size, 40, 2 * SHEET) &&
			whole(turn, -360, 360)
			? ({ stamp, color, x, y, size, turn } as Stamp)
			: undefined;
	}
	const { pen, points } = item;
	return whole(pen, 0, PENS.length - 1) &&
		typeof points === "string" &&
		points.length % FIGURES === 0 &&
		/^(?:[\w-]{5})+$/.test(points) &&
		// Two characters could name a place far outside.
		unpackPoints(points).every(([x, y]) => Math.max(x, y) <= SHEET + OVER)
		? ({ pen, color, points } as Line)
		: undefined;
}

/** Takes apart what a visitor sent and puts together only what is allowed. */
export function readDraft(value: unknown): Draft | undefined {
	if (typeof value !== "object" || value === null) return undefined;
	const { kind, name, text, items } = value as Record<string, unknown>;
	const signed = clean(name ?? "", MAX_NAME);
	if (signed === undefined) return undefined;
	if (kind === "note") {
		const said = clean(text, MAX_TEXT, true);
		return said ? { kind, name: signed, text: said, items: [] } : undefined;
	}
	if (kind !== "sticker" || !Array.isArray(items)) return undefined;
	if (!items.length || items.length > MAX_ITEMS) return undefined;
	const drawn = items.map(readItem);
	if (drawn.some((item) => !item)) return undefined;
	return JSON.stringify(drawn).length <= MAX_DRAWING
		? { kind, name: signed, text: "", items: drawn as Item[] }
		: undefined;
}
