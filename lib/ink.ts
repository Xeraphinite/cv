/*
 * Turns recorded pen strokes into the marks of a marker. Shared by the site and by
 * the page that records them (scripts/handwriting.html), so keep it plain.
 */

/** Place on the paper, whose width is 1, the pressure from 0 to 1, and the time in ms. */
export type InkPoint = readonly [
	x: number,
	y: number,
	pressure: number,
	time: number,
];
type Place = { x: number; y: number; width: number };

/**
 * Adaptive ink is white, and black where the print is light. A stroke changes in the
 * middle of a line when it crosses from the photo to the paper.
 */
export const adaptiveInk = {
	name: "auto",
	onDark: "#fcfcff",
	onLight: "#17161a",
} as const;

const round = (value: number) => Math.round(value * 1e4) / 1e4;

/** An even, calm line through the points, with the width of the marker at each place. */
export function inkLine(points: readonly InkPoint[], size: number): Place[] {
	let places: Place[] = [];
	for (const [x, y, pressure] of points) {
		const last = places.at(-1);
		if (last && Math.hypot(x - last.x, y - last.y) < size * 0.08) continue;
		// A marker gives way only a little under the hand.
		places.push({ x, y, width: size * (0.75 + 0.5 * pressure) });
	}
	for (let pass = 0; pass < 2; pass++) {
		places = places.map((place, i) => {
			const before = places[i - 1];
			const after = places[i + 1];
			if (!before || !after) return place;
			const calm = (key: keyof Place) =>
				(before[key] + 2 * place[key] + after[key]) / 4;
			return { x: calm("x"), y: calm("y"), width: calm("width") };
		});
	}
	// Curves through the places, in steps too short to see.
	const line = places.slice(0, 1);
	for (let i = 1; i < places.length; i++) {
		const [a, b, c, d] = [
			places[i - 2] ?? places[i - 1],
			places[i - 1],
			places[i],
			places[i + 1] ?? places[i],
		];
		const steps = Math.max(
			1,
			Math.round(Math.hypot(c.x - b.x, c.y - b.y) / (size * 0.35)),
		);
		for (let step = 1; step <= steps; step++) {
			const t = step / steps;
			const curve = (key: "x" | "y") =>
				b[key] +
				(t / 2) *
					(c[key] -
						a[key] +
						t *
							(2 * a[key] -
								5 * b[key] +
								4 * c[key] -
								d[key] +
								t * (3 * (b[key] - c[key]) + d[key] - a[key])));
			line.push({
				x: curve("x"),
				y: curve("y"),
				width: b.width + (c.width - b.width) * t,
			});
		}
	}
	return line;
}

/** Leaves out the places that lie closer to a straight line than the eye can tell. */
export function thinLine(line: readonly Place[], tolerance: number): Place[] {
	if (line.length < 3) return [...line];
	const first = line[0];
	const last = line[line.length - 1];
	const [dx, dy, dw] = [
		last.x - first.x,
		last.y - first.y,
		last.width - first.width,
	];
	const length = dx * dx + dy * dy || 1;
	let farthest = 0;
	let at = 0;
	for (let i = 1; i < line.length - 1; i++) {
		const { x, y, width } = line[i];
		const t = Math.min(
			1,
			Math.max(0, ((x - first.x) * dx + (y - first.y) * dy) / length),
		);
		const away =
			Math.hypot(x - first.x - t * dx, y - first.y - t * dy) +
			Math.abs(width - first.width - t * dw) / 2;
		if (away > farthest) {
			farthest = away;
			at = i;
		}
	}
	if (farthest <= tolerance) return [first, last];
	return [
		...thinLine(line.slice(0, at + 1), tolerance),
		...thinLine(line.slice(at), tolerance).slice(1),
	];
}

const disc = ({ x, y, width }: Place) => {
	const r = round(width / 2);
	return `M${round(x - r)} ${round(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
};

/** The shape of a line of ink as an SVG path, to be filled. */
export function inkShape(line: readonly Place[]) {
	if (line.length === 0) return "";
	let shape = disc(line[0]);
	if (line.length === 1) return shape;
	const left: string[] = [];
	const right: string[] = [];
	const close = () => {
		if (left.length > 1)
			shape += `M${left.join("L")}L${right.reverse().join("L")}z`;
		left.length = 0;
		right.length = 0;
	};
	const angle = (i: number) =>
		Math.atan2(line[i + 1].y - line[i].y, line[i + 1].x - line[i].x);
	const edge = (place: Place, way: number) => {
		const [dx, dy] = [
			(Math.sin(way) * place.width) / 2,
			(-Math.cos(way) * place.width) / 2,
		];
		left.push(`${round(place.x + dx)} ${round(place.y + dy)}`);
		right.push(`${round(place.x - dx)} ${round(place.y - dy)}`);
	};
	for (let i = 0; i < line.length; i++) {
		const into = i > 0 ? angle(i - 1) : angle(0);
		const out = i < line.length - 1 ? angle(i) : into;
		let turn = out - into;
		if (turn > Math.PI) turn -= 2 * Math.PI;
		if (turn < -Math.PI) turn += 2 * Math.PI;
		if (Math.abs(turn) < 0.35) {
			edge(line[i], into + turn / 2);
			continue;
		}
		// Round a corner off with the tip of the marker.
		edge(line[i], into);
		close();
		shape += disc(line[i]);
		edge(line[i], out);
	}
	close();
	return shape + disc(line[line.length - 1]);
}

/**
 * When each stroke starts and how long it takes, in ms. It keeps the rhythm of the
 * hand without the long pauses. The owner can change the speed of a stroke, let the
 * pen wait before it, and change the tempo of the whole.
 */
export function inkTimes(
	strokes: readonly {
		points: readonly InkPoint[];
		speed?: number;
		pause?: number;
	}[],
	tempo = 1,
	longest = 1700,
) {
	const natural = strokes.map(({ points }, i) => {
		const start = points[0]?.[3] ?? 0;
		const previous = strokes[i - 1]?.points.at(-1)?.[3] ?? start;
		return {
			wait: Math.min(120, Math.max(30, start - previous)),
			length: Math.max(40, (points.at(-1)?.[3] ?? start) - start),
		};
	});
	const all = natural.reduce((sum, { wait, length }) => sum + wait + length, 0);
	const pace = Math.min(1, longest / all) / tempo;
	let now = 0;
	return natural.map(({ wait, length }, i) => {
		const { speed = 1, pause = 0 } = strokes[i];
		const delay = now + (wait * pace) / speed + pause;
		now = delay + (length * pace) / speed;
		return {
			delay: Math.round(delay),
			length: Math.round((length * pace) / speed),
		};
	});
}
