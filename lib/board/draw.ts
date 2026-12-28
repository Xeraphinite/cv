import { inkLine, inkShape } from "@/lib/ink";
import { COLORS, isStamp, type Item, PENS, SHEET, unpackPoints } from "./post";
import { stampLines } from "./stamps";

/** One line as it is printed. The sheet is 1 wide here, as in `lib/ink.ts`. */
export interface Stroke {
	line: ReturnType<typeof inkLine>;
	color: string;
	shape: Path2D;
}

/** The pen of the ready-made stickers, on their sheet of 100. */
const STAMP_PEN = 3.1;

const strokes = new WeakMap<Item, Stroke[]>();

function strokeOf(
	points: Parameters<typeof inkLine>[0],
	size: number,
	color: string,
): Stroke {
	const line = inkLine(points, size);
	return { line, color, shape: new Path2D(inkShape(line)) };
}

function makeStrokes(item: Item): Stroke[] {
	const color = COLORS[item.color];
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

export function paint(g: CanvasRenderingContext2D, items: readonly Stroke[]) {
	for (const { shape, color } of items) {
		g.fillStyle = color;
		g.fill(shape);
	}
}

/** The first part of the drawing, as if the pen had come so far. */
export function paintPart(
	g: CanvasRenderingContext2D,
	items: readonly Stroke[],
	share: number,
) {
	const lengths = items.map(({ line }) => line.length + 6);
	let left = share * lengths.reduce((sum, length) => sum + length, 0);
	for (const [i, item] of items.entries()) {
		if (left <= 0) return;
		if (left >= item.line.length) paint(g, [item]);
		else {
			g.fillStyle = item.color;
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
		if (line.length === 1) g.lineTo((line[0].x - left) * scale, (line[0].y - top) * scale);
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
			while (x < width && !outside[y * width + x] && alpha(y * width + x) <= 250) x++;
			g.fillRect(start, y, x - start, 1);
		}
	}
}
