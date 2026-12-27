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

// Mathis Claude as flat cut-outs, one in front of another, after his small
// official portrait: long white hair, one loop of it standing off, worried eyes,
// a wide hood, belts on the sleeves and black ribbons. The chin is at 0.

/** A closed line that is smooth, with a corner at every point marked `true`. */
function shape(points: [number, number, boolean?][], steps = 5): Outline {
	const outline = curve(
		points.flatMap(
			([x, y, corner]): Outline =>
				corner
					? [
							[x, y],
							[x, y],
							[x, y],
						]
					: [[x, y]],
		),
		steps,
	);
	return outline.filter(
		([x, y], i) =>
			!i || Math.hypot(x - outline[i - 1][0], y - outline[i - 1][1]) > 0.004,
	);
}

/** A loop of hair or ribbon, thin at one end. */
const loop = (width: number, height: number, thick: number) =>
	prism(
		circle(0, 0, 1, 22).map(([x, y]) => [x * width, y * height]),
		0.06,
		[
			circle(0, 0, 1, 22).map(([x, y]): [number, number] => [
				x * (width - thick),
				y * (height - thick) + thick * 0.35,
			]),
		],
	);

const backHair = prism(
	shape([
		[0, 2.2],
		[0.95, 1.8],
		[1.2, 0.9],
		[1.22, 0.1],
		[1.42, -0.42],
		[1.7, -0.78, true],
		[1.3, -0.72],
		[1.2, -1.12, true],
		[0.8, -0.9],
		[0, -1.0],
		[-0.9, -1.05],
		[-1.32, -1.5, true],
		[-1.42, -1.08],
		[-1.95, -1.32, true],
		[-1.86, -0.86],
		[-2.38, -0.86, true],
		[-1.95, -0.36],
		[-1.56, 0.3],
		[-1.32, 1.0],
		[-0.95, 1.8],
	]),
	0.08,
);
const face = prism(
	curve([
		[0, 0],
		[0.3, 0.07],
		[0.7, 0.34],
		[0.93, 0.8],
		[0.84, 1.4],
		[0, 1.7],
		[-0.84, 1.4],
		[-0.93, 0.8],
		[-0.7, 0.34],
		[-0.3, 0.07],
	]),
	0.08,
);
// The crown with its fringe: open over one eye, three tips between the eyes.
const crown = prism(
	shape([
		[-0.98, 0.7, true],
		[-1.2, 0.95],
		[-1.16, 1.5],
		[-0.78, 2.06],
		[-0.1, 2.34],
		[0.62, 2.18],
		[1.1, 1.66],
		[1.24, 1.0],
		[1.18, 0.4],
		[0.92, -0.16, true],
		[0.98, 0.3],
		[0.92, 0.72],
		[0.86, 1.04, true],
		[0.74, 0.94, true],
		[0.62, 1.16, true],
		[0.36, 0.84, true],
		[0.28, 1.06, true],
		[0.08, 0.6, true],
		[0.02, 1.02],
		[-0.02, 1.22, true],
		[-0.16, 0.98, true],
		[-0.24, 1.26],
		[-0.5, 1.36],
		[-0.78, 1.16],
	]),
	0.08,
);
/** The long lock in front of his ear. */
const lock = prism(
	shape([
		[0.02, 1.5, true],
		[0.22, 1.0],
		[0.24, 0.3],
		[0.3, -0.4],
		[0.52, -1.08, true],
		[0.1, -0.66],
		[-0.12, -0.1],
		[-0.2, 0.7],
	]),
	0.07,
);
const wideLoop = loop(0.42, 0.66, 0.17);
const smallLoop = loop(0.23, 0.52, 0.12);
const iris = prism(
	circle(0, 0, 1, 16).map(([x, y]) => [x * 0.17, y * 0.25]),
	0.03,
);
const pupil = prism(
	circle(0, 0, 1, 12).map(([x, y]) => [x * 0.085, y * 0.13]),
	0.03,
);
const glint = prism(circle(0, 0, 0.062, 8), 0.03);
/** Thick in the middle and drooping at the outer end. */
const lid = prism(
	shape([
		[-0.24, 0.1, true],
		[-0.06, 0.25],
		[0.14, 0.2],
		[0.34, -0.02, true],
		[0.16, 0.1],
		[-0.04, 0.14],
	]),
	0.04,
);
const closed = prism(
	shape([
		[-0.24, 0.06, true],
		[0, -0.08],
		[0.3, 0.02, true],
		[0, -0.02],
	]),
	0.04,
);
const cheek = prism(
	circle(0, 0, 1, 12).map(([x, y]) => [x * 0.17, y * 0.1]),
	0.02,
);
const neck = box(0.5, 0.5, 0.06);
const choker = box(0.52, 0.17, 0.08);
const coat = prism(
	shape([
		[0, -0.1],
		[0.62, -0.2],
		[1.08, -0.62],
		[1.34, -1.24],
		[1.4, -1.56, true],
		[-1.4, -1.56, true],
		[-1.34, -1.24],
		[-1.08, -0.62],
		[-0.62, -0.2],
	]),
	0.1,
);
/** The hood lies open on his shoulders. Its lining is light. */
const hood = prism(
	shape([
		[-0.3, 0.02],
		[-0.86, 0.02],
		[-1.16, -0.3, true],
		[-0.66, -0.66],
		[0, -1.06, true],
		[0.66, -0.66],
		[1.16, -0.3, true],
		[0.86, 0.02],
		[0.3, 0.02],
		[0, -0.42, true],
	]),
	0.08,
);
const bowLoop = loop(0.4, 0.2, 0.09);
const tail = prism(
	shape([
		[0, 0.05],
		[0.4, 0.12],
		[0.8, -0.02],
		[1.16, 0.18, true],
		[0.8, -0.14],
		[0.4, 0],
		[0, -0.05],
	]),
	0.04,
);

type Add = (
	mesh: Part["mesh"],
	tone: number,
	x: number,
	y: number,
	z: number,
	shaped?: Matrix,
) => Part;

/** Head and shoulders. `look` moves the eyes and `shut` closes them. */
function bust(
	at: Matrix,
	look = 0,
	shut = 0,
	tilt = 0,
): { parts: Part[]; lines: Vec[][] } {
	const on =
		(base: Matrix): Add =>
		(mesh, tone, x, y, z, shaped) => {
			const spot = compose(base, place(x, y, z));
			return { mesh, tone, matrix: shaped ? compose(spot, shaped) : spot };
		};
	const head = compose(at, compose(place(0, 0.02, 0), turn("z", -0.13 - tilt)));
	const body = on(at);
	const add = on(head);
	const line = (base: Matrix, points: [number, number][], z: number) =>
		pencil(points.map(([x, y]): Vec => compose(base, place(x, y, z))[3]));
	const strand = (points: [number, number][], z = 0.26) =>
		line(head, points, z);
	const mirror = stretch(-1, 1, 1);

	return {
		parts: [
			add(backHair, 0.1, 0, 0, -0.5),
			body(tail, solid, 0.9, -1.02, -0.36),
			body(tail, solid, 0.8, -1.2, -0.34, turn("z", -0.42)),
			body(bowLoop, solid, -1.5, -0.86, -0.3, turn("z", -0.5)),
			body(bowLoop, solid, -1.42, -1.24, -0.28, turn("z", 0.35)),
			body(coat, black, 0, 0, -0.2),
			body(neck, paper, 0, -0.16, -0.12),
			body(choker, solid, 0, -0.2, -0.06),
			body(hood, grey * 1.5, 0, 0, 0),
			add(face, paper, 0, 0, 0.1),
			...[-1, 1].flatMap((side) => {
				const x = side * 0.47;
				const flip = side < 0 ? mirror : undefined;
				return [
					add(cheek, 0.16, side * 0.62, 0.3, 0.16),
					...(shut > 0.5
						? [add(closed, solid, x, 0.6, 0.2, flip)]
						: [
								add(iris, grey * 1.3, x + look * 0.07, 0.61, 0.17),
								add(pupil, solid, x + look * 0.09, 0.64, 0.2),
								add(glint, paper, x + look * 0.07 - 0.07, 0.7, 0.23),
								add(lid, solid, x, 0.62, 0.2, flip),
							]),
				];
			}),
			add(lock, paper, -1.02, 0, 0.24),
			add(crown, paper, 0, 0, 0.2),
			add(wideLoop, paper, 1.34, 1.42, 0.12, turn("z", -0.3)),
			add(smallLoop, paper, 1.04, 1.3, 0.3, turn("z", 0.16)),
		],
		lines: [
			// Worried eyebrows
			strand(
				[
					[-0.26, 1.02],
					[-0.44, 1.02],
					[-0.62, 0.94],
				],
				0.24,
			),
			// A mouth that is about to say something
			strand(
				[
					[-0.13, 0.23],
					[-0.06, 0.28],
					[0.02, 0.24],
					[0.1, 0.28],
					[0.17, 0.22],
				],
				0.24,
			),
			// The parting, and strands that follow the crown
			strand([
				[0.98, 1.78],
				[0.6, 1.72],
				[0.28, 1.46],
				[0.1, 1.12],
			]),
			strand([
				[0.98, 1.78],
				[0.72, 1.5],
				[0.6, 1.16],
			]),
			strand([
				[0.92, 1.84],
				[0.3, 1.86],
				[-0.3, 1.66],
				[-0.62, 1.36],
			]),
			strand([
				[-0.1, 2.12],
				[-0.62, 1.86],
				[-0.92, 1.4],
			]),
			strand(
				[
					[-0.98, 0.8],
					[-0.94, 0.1],
					[-0.74, -0.6],
				],
				0.31,
			),
			strand(
				[
					[-1.4, 0.4],
					[-1.62, -0.3],
					[-1.95, -0.8],
				],
				-0.44,
			),
			strand(
				[
					[-1.24, 0.1],
					[-1.36, -0.5],
					[-1.62, -1.0],
				],
				-0.44,
			),
			line(
				at,
				[
					[-0.98, -0.28],
					[-0.6, -0.54],
					[0, -0.88],
					[0.6, -0.54],
					[0.98, -0.28],
				],
				0.06,
			),
		],
	};
}

/** Mathis Claude as an acrylic stand. He hides behind his book, then looks out. */
export function mathis(): Scene {
	const foot = bar(1.5, 1.5, 0.12, 40);
	const cover = box(1.5, 0.98, 0.12);
	const pages = box(1.42, 0.92, 0.1);
	const frame = prism(
		[
			[-0.64, -0.39],
			[0.64, -0.39],
			[0.64, 0.39],
			[-0.64, 0.39],
		],
		0.03,
		[
			[
				[-0.57, -0.32],
				[0.57, -0.32],
				[0.57, 0.32],
				[-0.57, 0.32],
			],
		],
	);
	const gem = prism(
		[
			[0, -0.2],
			[0.15, 0],
			[0, 0.2],
			[-0.15, 0],
		],
		0.03,
	);
	const sleeve = prism(
		shape([
			[-0.24, 0.62],
			[0.1, 0.6],
			[0.3, 0.1],
			[0.34, -0.36],
			[-0.12, -0.4],
			[-0.34, 0.1],
		]),
		0.1,
	);
	const belt = prism(
		[
			[-0.3, -0.05],
			[0.34, -0.09],
			[0.35, 0.05],
			[-0.3, 0.09],
		],
		0.06,
	);
	const finger = prism(roundedRectangle(0.12, 0.05, 0.045), 0.08);
	const feather = prism(
		shape([
			[0, -0.7, true],
			[0.06, -0.3],
			[0.2, 0.1],
			[0.16, 0.5],
			[-0.06, 0.92, true],
			[-0.16, 0.5],
			[-0.12, 0.1],
			[-0.04, -0.3],
		]),
		0.05,
	);
	const beat = 3.4;

	return {
		center: [0, 1.7, 0],
		period: beat,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			const hide = (during(t, 0.04, 0.2) - during(t, 0.5, 0.7)) * progress;
			// He blinks once behind the book and looks around it.
			const shut = (during(t, 0.2, 0.22) - during(t, 0.32, 0.34)) * progress;
			const glance = (during(t, 0.36, 0.42) - during(t, 0.62, 0.72)) * progress;
			const stand = compose(
				turn("y", 0.56),
				compose(place(0, 1.62, 0), turn("x", -0.2)),
			);
			const { parts, lines } = bust(stand, -glance, shut, hide * 0.05);
			const lift = hide * 0.92;
			const book = compose(
				stand,
				compose(place(0.04, -1.02 + lift, 0.5), turn("z", 0.06)),
			);
			const add = (
				base: Matrix,
				mesh: Part["mesh"],
				tone: number,
				x: number,
				y: number,
				z: number,
				shaped?: Matrix,
			): Part => {
				const spot = compose(base, place(x, y, z));
				return { mesh, tone, matrix: shaped ? compose(spot, shaped) : spot };
			};
			return {
				parts: [
					{
						mesh: foot,
						tone: white,
						matrix: compose(turn("y", 0.56), stretch(1, 1, 0.5)),
					},
					...parts,
					...[-1, 1].flatMap((side) => {
						const flip = side < 0 ? stretch(-1, 1, 1) : undefined;
						const y = -0.92 + lift * 0.8;
						return [
							add(stand, sleeve, grey * 1.5, side * 0.98, y, 0.3, flip),
							add(stand, belt, solid, side * 0.96, y + 0.02, 0.38, flip),
							add(stand, belt, solid, side * 0.98, y - 0.22, 0.38, flip),
						];
					}),
					add(book, pages, paper, 0.03, 0.05, -0.06),
					add(book, cover, black * 1.25, 0, 0, 0.04),
					add(book, frame, paper, 0, 0, 0.13),
					add(book, gem, paper, 0, 0, 0.13),
					...[-1, 1].flatMap((side) =>
						[-0.2, -0.07, 0.06].map((y) =>
							add(book, finger, paper, side * 0.74, y - 0.1, 0.16),
						),
					),
					add(
						stand,
						feather,
						grey,
						1.42,
						-0.42 + lift * 0.8,
						0.42,
						turn("z", -0.42),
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
