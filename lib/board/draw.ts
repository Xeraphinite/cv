import { inkLine, inkShape } from "@/lib/ink";
import { inkOn, paperOf } from "./colors";
import {
	type Color,
	isStamp,
	type Item,
	PENS,
	SHEET,
	unpackPoints,
} from "./post";
import { stampLines } from "./stamps";

/** One line as it is printed. The sheet is 1 wide here, as in `lib/ink.ts`. */
export interface Stroke {
	line: ReturnType<typeof inkLine>;
	color: Color;
	shape: Path2D;
}

/** The pen of the ready-made stickers, on their sheet of 100. */
const STAMP_PEN = 3.1;

const strokes = new WeakMap<Item, Stroke[]>();

function strokeOf(
	points: Parameters<typeof inkLine>[0],
	size: number,
	color: Color,
): Stroke {
	const line = inkLine(points, size);
	return { line, color, shape: new Path2D(inkShape(line)) };
}

function makeStrokes(item: Item): Stroke[] {
	const { color } = item;
	if (!isStamp(item)) {
		const points = unpackPoints(item.points).map(
			([x, y, pressure]) => [x / SHEET, y / SHEET, pressure, 0] as const,
		);
		return [strokeOf(points, PENS[item.pen] / SHEET, color)];
	}
	const size = item.size / SHEET;
	const angle = (item.turn * Math.PI) / 180;
	const [cos, sin] = [Math.cos(angle) * size, Math.sin(angle) * size];
	return (stampLines[item.stamp] ?? []).map((line) =>
		strokeOf(
			line.map(([x, y]) => {
				const [dx, dy] = [x / 100 - 0.5, y / 100 - 0.5];
				return [
					item.x / SHEET + dx * cos - dy * sin,
					item.y / SHEET + dx * sin + dy * cos,
					0.5,
					0,
				] as const;
			}),
			(STAMP_PEN / 100) * size,
			color,
		),
	);
}

/** The lines of one item, made once. */
export function strokesOf(item: Item) {
	let made = strokes.get(item);
	if (!made) {
		made = makeStrokes(item);
		strokes.set(item, made);
	}
	return made;
}

export function paint(
	g: CanvasRenderingContext2D,
	items: readonly Stroke[],
	isDark: boolean,
) {
	for (const { shape, color } of items) {
		g.fillStyle = inkOn(color, isDark);
		g.fill(shape);
	}
}

/** The first part of the drawing, as if the pen had come so far. */
export function paintPart(
	g: CanvasRenderingContext2D,
	items: readonly Stroke[],
	share: number,
	isDark: boolean,
) {
	const lengths = items.map(({ line }) => line.length + 6);
	let left = share * lengths.reduce((sum, length) => sum + length, 0);
	for (const [i, item] of items.entries()) {
		if (left <= 0) return;
		if (left >= item.line.length) paint(g, [item], isDark);
		else {
			g.fillStyle = inkOn(item.color, isDark);
			g.fill(new Path2D(inkShape(item.line.slice(0, Math.ceil(left)))));
		}
		left -= lengths[i];
	}
}

export function boundsOf(items: readonly Stroke[]) {
	let [left, top, right, bottom] = [9, 9, -9, -9];
	for (const { line } of items) {
		for (const { x, y, width } of line) {
			left = Math.min(left, x - width / 2);
			top = Math.min(top, y - width / 2);
			right = Math.max(right, x + width / 2);
			bottom = Math.max(bottom, y + width / 2);
		}
	}
	return { left, top, width: right - left, height: bottom - top };
}

export type Bounds = ReturnType<typeof boundsOf>;

/** How far the paper goes around a drawing, in CSS pixels. */
const EDGE = 7;
/** A small doodle is not blown up to the whole width. */
const LEAST = 0.5;
const TALLEST = 1.2;

export interface Print {
	/** What has to be drawn, and where the sheet lies on the canvas. */
	strokes: Stroke[];
	place: () => CanvasRenderingContext2D;
}

/**
 * Cuts a drawing out of paper and prints it: the paper on one canvas and the ink
 * on another. It fills `width`, or stays where it is on a sheet of that width.
 */
export function printSticker(
	[paper, ink]: readonly [HTMLCanvasElement, HTMLCanvasElement],
	items: readonly Item[],
	{
		width,
		isDark,
		isInPlace = false,
		edge = EDGE,
	}: { width: number; isDark: boolean; isInPlace?: boolean; edge?: number },
): Print | undefined {
	const strokes = items.flatMap(strokesOf);
	const g = ink.getContext("2d");
	if (!width || !g || !strokes.length) return undefined;
	const bounds = boundsOf(strokes);
	const ratio = Math.min(3, window.devicePixelRatio || 1);
	const room = width - 2 * edge;
	const scale = isInPlace
		? width
		: Math.min(
				room / Math.max(LEAST, bounds.width),
				(room * TALLEST) / Math.max(LEAST, bounds.height),
			);
	// On the sheet the paper may go beyond the border by its edge.
	const [left, top] = isInPlace
		? [-edge / scale, -edge / scale]
		: [bounds.left - edge / scale, bounds.top - edge / scale];
	const size = (
		isInPlace ? [width, width] : [bounds.width * scale, bounds.height * scale]
	).map((length) => length + 2 * edge);
	for (const canvas of [paper, ink]) {
		canvas.width = Math.ceil(size[0] * ratio);
		canvas.height = Math.ceil(size[1] * ratio);
		canvas.style.width = `${size[0]}px`;
		canvas.style.height = `${size[1]}px`;
	}
	const k = scale * ratio;
	cutPaper(
		paper,
		strokes,
		{ left, top, scale: k, edge: (edge - 1) * ratio },
		paperOf(isDark),
	);
	const place = () => {
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, ink.width, ink.height);
		g.setTransform(k, 0, 0, k, -left * k, -top * k);
		return g;
	};
	paint(place(), strokes, isDark);
	return { strokes, place };
}

/**
 * The paper of a sticker: the drawing with a white edge around it, cut out as
 * one piece. `scale` and `edge` are in pixels of the canvas.
 */
export function cutPaper(
	canvas: HTMLCanvasElement,
	items: readonly Stroke[],
	{ left, top, scale, edge }: Record<"left" | "top" | "scale" | "edge", number>,
	color: string,
) {
	const g = canvas.getContext("2d", { willReadFrequently: true });
	if (!g) return;
	const { width, height } = canvas;
	g.clearRect(0, 0, width, height);
	g.strokeStyle = color;
	g.lineCap = "round";
	g.lineJoin = "round";
	for (const { line } of items) {
		g.beginPath();
		let widest = 0;
		for (const { x, y, width } of line) {
			g.lineTo((x - left) * scale, (y - top) * scale);
			widest = Math.max(widest, width);
		}
		// A single place is a dot.
		if (line.length === 1)
			g.lineTo((line[0].x - left) * scale, (line[0].y - top) * scale);
		g.lineWidth = widest * scale + 2 * edge;
		g.stroke();
	}

	// Whatever cannot be reached from outside is a hole, and a cutter leaves
	// none: fill it with paper.
	const picture = g.getImageData(0, 0, width, height);
	const alpha = (i: number) => picture.data[i * 4 + 3];
	const outside = new Uint8Array(width * height);
	const todo: number[] = [];
	const reach = (i: number) => {
		if (outside[i] || alpha(i) > 250) return;
		outside[i] = 1;
		todo.push(i);
	};
	for (let x = 0; x < width; x++) {
		reach(x);
		reach((height - 1) * width + x);
	}
	for (let y = 0; y < height; y++) {
		reach(y * width);
		reach(y * width + width - 1);
	}
	for (let i = todo.pop(); i !== undefined; i = todo.pop()) {
		const x = i % width;
		if (x > 0) reach(i - 1);
		if (x < width - 1) reach(i + 1);
		if (i >= width) reach(i - width);
		if (i < (height - 1) * width) reach(i + width);
	}
	g.fillStyle = color;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const i = y * width + x;
			if (outside[i] || alpha(i) > 250) continue;
			const start = x;
			while (
				x < width &&
				!outside[y * width + x] &&
				alpha(y * width + x) <= 250
			)
				x++;
			g.fillRect(start, y, x - start, 1);
		}
	}
}
