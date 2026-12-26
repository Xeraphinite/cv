import {
	bar,
	box,
	circle,
	compose,
	type Matrix,
	type Part,
	place,
	prism,
	stretch,
	turn,
	type Vec,
} from "./render";
import {
	black,
	during,
	grey,
	paper,
	roundedRectangle,
	type Scene,
	solid,
	white,
} from "./scene";

type Outline = [number, number][];

/** A smooth closed line through a few points. */
function curve(points: Outline, steps = 5): Outline {
	const n = points.length;
	return points.flatMap((_, i) => {
		const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
		return Array.from({ length: steps }, (_, s): [number, number] => {
			const t = s / steps;
			const mix = (axis: 0 | 1) =>
				0.5 *
				(2 * b[axis] +
					(c[axis] - a[axis]) * t +
					(2 * a[axis] - 5 * b[axis] + 4 * c[axis] - d[axis]) * t ** 2 +
					(3 * b[axis] - a[axis] - 3 * c[axis] + d[axis]) * t ** 3);
			return [mix(0), mix(1)];
		});
	});
}

/** Points along straight pieces, close enough to print as a pencil line. */
function pencil(points: Vec[]): Vec[] {
	return points.slice(1).flatMap((end, i) => {
		const start = points[i];
		const steps = 28;
		return Array.from({ length: steps }, (_, s): Vec => {
			const t = s / steps;
			return [
				start[0] + (end[0] - start[0]) * t,
				start[1] + (end[1] - start[1]) * t,
				start[2] + (end[2] - start[2]) * t,
			];
		});
	});
}

// Mathis Claude as flat cut-outs, one in front of another. The chin is at 0.
const backHair = prism(
	curve([
		[0, 1.86],
		[0.7, 1.66],
		[0.98, 1.05],
		[1.0, 0.3],
		[1.2, -0.5],
		[1.12, -1.3],
		[1.36, -1.98],
		[0.86, -1.86],
		[0.6, -2.1],
		[0, -1.9],
		[-0.6, -2.1],
		[-0.9, -1.84],
		[-1.34, -2.02],
		[-1.14, -1.3],
		[-1.2, -0.5],
		[-1.0, 0.3],
		[-0.98, 1.05],
		[-0.7, 1.66],
	]),
	0.12,
);
const face = prism(
	curve([
		[0, 0],
		[0.34, 0.16],
		[0.62, 0.52],
		[0.68, 1.0],
		[0.5, 1.5],
		[0, 1.62],
		[-0.5, 1.5],
		[-0.68, 1.0],
		[-0.62, 0.52],
		[-0.34, 0.16],
	]),
	0.1,
);
const neck = box(0.46, 0.5, 0.08);
const choker = box(0.48, 0.13, 0.1);
const coat = prism(
	curve([
		[0, -0.42],
		[0.42, -0.3],
		[1.1, -0.62],
		[1.42, -1.2],
		[1.5, -2.02],
		[0, -2.06],
		[-1.5, -2.02],
		[-1.42, -1.2],
		[-1.1, -0.62],
		[-0.42, -0.3],
	]),
	0.14,
);
// A parting left of the middle, with tips that stop above the eyes.
const fringe = prism(
	[
		[-0.2, 1.8],
		[0.36, 1.74],
		[0.74, 1.44],
		[0.86, 0.96],
		[0.8, 0.42],
		[0.66, 0.78],
		[0.62, 1.06],
		[0.48, 0.84],
		[0.42, 1.08],
		[0.24, 0.8],
		[0.14, 1.1],
		[-0.02, 0.86],
		[-0.16, 1.24],
		[-0.32, 0.88],
		[-0.44, 1.1],
		[-0.6, 0.84],
		[-0.68, 0.7],
		[-0.8, 0.38],
		[-0.86, 0.96],
		[-0.72, 1.46],
	],
	0.1,
);
const lock = prism(
	curve([
		[0.02, 0.9],
		[0.17, 0.3],
		[0.1, -0.4],
		[0.24, -1.0],
		[0.04, -1.7],
		[-0.1, -1.0],
		[-0.16, -0.3],
		[-0.12, 0.4],
	]),
	0.08,
);
const lid = prism(
	[
		[-0.21, -0.03],
		[-0.1, 0.08],
		[0.1, 0.09],
		[0.21, 0.01],
		[0.1, 0.03],
		[-0.1, 0.01],
	],
	0.05,
);
const iris = prism(
	circle(0, 0, 1, 14).map(([x, y]): [number, number] => [x * 0.115, y * 0.135]),
	0.04,
);
const pupil = prism(circle(0, 0, 0.05, 10), 0.05);
const glint = prism(circle(0, 0, 0.034, 8), 0.05);

/** Head and shoulders. `look` moves the eyes and `shut` closes them. */
function bust(
	at: Matrix,
	look = 0,
	shut = 0,
): { parts: Part[]; lines: Vec[][] } {
	const add = (
		mesh: Part["mesh"],
		tone: number,
		x: number,
		y: number,
		z: number,
	): Part => ({ mesh, tone, matrix: compose(at, place(x, y, z)) });
	const strand = (points: [number, number][], z: number) =>
		pencil(
			points.map(([x, y]): Vec => {
				const m = compose(at, place(x, y, z));
				return m[3];
			}),
		);
	return {
		parts: [
			add(backHair, paper, 0, 0, -0.3),
			add(neck, paper, 0, -0.2, -0.14),
			add(coat, grey * 1.5, 0, 0, -0.12),
			add(choker, solid, 0, -0.26, -0.08),
			add(face, paper, 0, 0, 0),
			...[-1, 1].flatMap((side) => {
				const x = side * 0.32;
				const open = 1 - shut;
				return [
					...(open > 0.35
						? [
								add(iris, grey * 2, x + look * 0.05, 0.62, 0.05),
								add(pupil, solid, x + look * 0.06, 0.61, 0.07),
								add(glint, paper, x + look * 0.05 - 0.04, 0.68, 0.1),
							]
						: []),
					{
						mesh: lid,
						tone: solid,
						matrix: compose(
							at,
							compose(place(x, 0.74 - shut * 0.13, 0.08), stretch(side, 1, 1)),
						),
					},
				];
			}),
			add(fringe, paper, 0, 0, 0.18),
			add(lock, paper, -0.84, 0.02, 0.12),
			{
				mesh: lock,
				tone: paper,
				matrix: compose(
					at,
					compose(place(0.84, 0.02, 0.12), stretch(-1, 1, 1)),
				),
			},
		],
		lines: [
			strand(
				[
					[-0.18, 1.78],
					[-0.34, 1.5],
					[-0.42, 1.2],
				],
				0.24,
			),
			strand(
				[
					[-0.12, 1.76],
					[0.16, 1.5],
					[0.26, 1.02],
				],
				0.24,
			),
			strand(
				[
					[0, 1.76],
					[0.44, 1.46],
					[0.58, 1.1],
				],
				0.24,
			),
			strand(
				[
					[-0.24, 1.76],
					[-0.58, 1.44],
					[-0.68, 0.96],
				],
				0.24,
			),
			strand(
				[
					[-0.98, 0.1],
					[-1.06, -0.8],
					[-1.02, -1.7],
				],
				-0.22,
			),
			strand(
				[
					[0.98, 0.1],
					[1.06, -0.8],
					[1.02, -1.7],
				],
				-0.22,
			),
		],
	};
}

/** Mathis Claude as an acrylic stand. He hides behind his book, then looks out. */
export function mathis(): Scene {
	const foot = bar(1.25, 1.25, 0.14, 36);
	const cover = box(1.72, 1.5, 0.2);
	const pages = box(1.6, 1.44, 0.12);
	const frame = prism(
		[
			[-0.74, -0.63],
			[0.74, -0.63],
			[0.74, 0.63],
			[-0.74, 0.63],
		],
		0.03,
		[
			[
				[-0.66, -0.55],
				[0.66, -0.55],
				[0.66, 0.55],
				[-0.66, 0.55],
			],
		],
	);
	const gem = prism(
		[
			[0, -0.24],
			[0.17, 0],
			[0, 0.24],
			[-0.17, 0],
		],
		0.03,
	);
	const finger = prism(roundedRectangle(0.13, 0.055, 0.05), 0.12);
	const beat = 3;

	return {
		span: 5.3,
		center: [0, 2.05, 0],
		period: beat,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			const hide = (during(t, 0.04, 0.22) - during(t, 0.5, 0.74)) * progress;
			const shut = (during(t, 0.76, 0.8) - during(t, 0.84, 0.9)) * progress;
			const stand = compose(
				turn("y", 0.52),
				compose(place(0, 2.2, 0), turn("x", -0.12)),
			);
			const { parts, lines } = bust(stand, -hide, Math.max(shut, hide * 0.3));
			const book = compose(
				stand,
				compose(place(0.1, -0.52 + hide * 0.62, 0.5), turn("z", 0.1)),
			);
			const on = (
				mesh: Part["mesh"],
				tone: number,
				x: number,
				y: number,
				z: number,
			): Part => ({ mesh, tone, matrix: compose(book, place(x, y, z)) });
			return {
				parts: [
					{
						mesh: foot,
						tone: white,
						matrix: compose(turn("y", 0.52), stretch(1.25, 1, 0.62)),
					},
					...parts,
					on(pages, paper, 0.03, 0.05, -0.1),
					on(cover, black * 1.3, 0, 0, 0.03),
					on(frame, paper, 0, 0, 0.14),
					on(gem, paper, 0, 0, 0.14),
					...[-1, 1].flatMap((side) =>
						[-0.42, -0.28, -0.14].map((y) =>
							on(finger, paper, side * 0.8, y, 0.14),
						),
					),
				],
				strokes: lines,
			};
		},
	};
}

/** An otome game: a portrait, a text box with a name, and what to answer. */
export function otome(): Scene {
	const frame = prism(roundedRectangle(2.5, 1.56, 0.16), 0.2);
	const screen = box(4.7, 2.86, 0.04);
	const text = box(4.5, 0.86, 0.1);
	const name = box(1.2, 0.27, 0.08);
	const words = [3.4, 2.5].map((size) => box(size, 0.09, 0.04));
	const answer = prism(roundedRectangle(0.92, 0.17, 0.08), 0.1);
	const foot = box(2.4, 0.16, 1.1);
	const heart = prism(
		curve([
			[0, -0.62],
			[0.42, -0.22],
			[0.66, 0.16],
			[0.52, 0.5],
			[0.2, 0.52],
			[0, 0.28],
			[-0.2, 0.52],
			[-0.52, 0.5],
			[-0.66, 0.16],
			[-0.42, -0.22],
		]),
		0.3,
	);
	const beat = 2.8;

	return {
		span: 6.1,
		center: [0, 1.85, 0],
		period: beat,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			// The marker goes down the list, then an answer fills and the heart jumps.
			const picked = t < 0.14 || t > 0.94 ? 0 : t < 0.3 ? 1 : 2;
			const pop = (during(t, 0.36, 0.46) - during(t, 0.72, 0.94)) * progress;
			const shut = (during(t, 0.5, 0.54) - during(t, 0.6, 0.66)) * progress;
			const set = compose(
				turn("y", 0.5),
				compose(place(0, 1.76, 0), turn("x", -0.14)),
			);
			const on = (
				mesh: Part["mesh"],
				tone: number,
				x: number,
				y: number,
				z: number,
			): Part => ({ mesh, tone, matrix: compose(set, place(x, y, z)) });
			const size = 0.66;
			const person = bust(
				compose(
					set,
					compose(place(-0.95, 0.14, 0.3), stretch(size, size, size)),
				),
				0,
				shut,
			);
			return {
				parts: [
					{
						mesh: foot,
						tone: black,
						matrix: compose(turn("y", 0.5), place(0, 0.08, 0)),
					},
					on(frame, black, 0, 0, 0),
					on(screen, 0.02, 0, 0, 0.1),
					...person.parts,
					on(text, solid, 0, -0.98, 0.5),
					on(name, paper, -1.5, -0.5, 0.58),
					...words.map((mesh, i) =>
						on(mesh, paper, i ? -0.65 : -0.2, -0.88 - i * 0.26, 0.56),
					),
					...[0, 1, 2].map((i) =>
						on(
							answer,
							i === (progress > 0.5 ? picked : 0) ? solid : paper,
							1.22,
							0.98 - i * 0.46,
							0.24,
						),
					),
					{
						mesh: heart,
						tone: black,
						matrix: compose(
							set,
							compose(
								place(2.24, 1.5, 0.45),
								compose(
									turn("z", -0.16),
									stretch(0.72 + pop * 0.42, 0.72 + pop * 0.42, 1),
								),
							),
						),
					},
				],
				strokes: person.lines,
			};
		},
	};
}
