import { type MarkName, readMark } from "./marks";
import {
	compose,
	type Mesh,
	type Part,
	place,
	prism,
	turn,
	type Vec,
} from "./render";
import { type Scene, solid, white } from "./scene";

const EDGE = 3.2;
/** The share of an edge that is taken off at each end, so that no tip is sharp. */
const CUT = 0.09;
/** From one side of the block to the next one. */
const SIDE = (Math.PI * 2) / 3;
/** Turns the first side to the reader, and leaves a little of the one on its right. */
const FACING = 0.16;
/** How much of the traced size a character has on its side. */
const SHARE = 0.46;

/** One syllable, ka, in three scripts, counted to the right. か was once a hurried 加. */
const signs: MarkName[] = ["가", "か", "加"];
/** When the tour shows the Japanese side, and when it is back at the Korean one. */
const TOUR = { japanese: 1.25, korean: 2.5 };

const radius = EDGE / Math.sqrt(3);
const height = EDGE * Math.sqrt(2 / 3);
/** How far a side leans back. */
const lean = Math.asin(1 / 3);

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const toward = (a: Vec, b: Vec, t: number): Vec => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
	a[2] + (b[2] - a[2]) * t,
];
const middleOf = (points: Vec[]) =>
	points
		.reduce((sum, point) => minus(sum, minus([0, 0, 0], point)))
		.map((value) => value / points.length) as Vec;

/** Four sides and, where the tips were, four small ones. It stands on the ground. */
function tetrahedron(): Mesh {
	const tips = [
		...[0, 1, 2].map((at): Vec => {
			const angle = Math.PI / 2 + (at + 0.5) * SIDE;
			return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
		}),
		[0, height, 0] as Vec,
	];
	const heart: Vec = [0, height / 4, 0];
	const others = (at: number) => tips.filter((_, i) => i !== at);

	return tips.flatMap((tip, at) => {
		const [a, b, c] = others(at);
		const large = [
			toward(a, b, CUT),
			toward(b, a, CUT),
			toward(b, c, CUT),
			toward(c, b, CUT),
			toward(c, a, CUT),
			toward(a, c, CUT),
		];
		const small = others(at).map((other) => toward(tip, other, CUT));
		return [large, small].map((points) => {
			// All sides lie around the heart, so the way out is away from it.
			const [x, y, z] = minus(middleOf(points), heart);
			const length = Math.hypot(x, y, z);
			return {
				loops: [points],
				normal: [x / length, y / length, z / length] as Vec,
			};
		});
	});
}

/** A character as thin pieces that lie on a side. */
const print = (name: MarkName) =>
	readMark(name).map(([outside, ...holes]) => {
		const [front, ...inside] = [outside, ...holes].map((loop) =>
			loop.map(([x, y]): [number, number] => [x * SHARE, y * SHARE]),
		);
		return prism(front, 0.05, inside);
	});

/**
 * The block of Kick, a tetrahedron. Korean stands in front, and beside it the
 * scripts that help with it: Chinese on the left and Japanese on the right.
 */
export function kick(): Scene {
	const facing = turn("y", FACING);
	/** Where the middle of a character lies: a third of the way up, and on the side. */
	const up = height * 0.3;
	const out = (radius / 2) * (1 - up / height);
	const parts: Part[] = [
		{ mesh: tetrahedron(), tone: white, matrix: facing },
		...signs.flatMap((name, side) =>
			print(name).map(
				(mesh): Part => ({
					mesh,
					tone: solid,
					matrix: compose(
						turn("y", FACING + side * SIDE),
						compose(place(0, up, out), turn("x", -lean)),
					),
				}),
			),
		),
	];

	return {
		center: [0, height * 0.4, 0],
		period: 3.6,
		once: true,
		// Chinese on the left, then Japanese on the right, and Korean in the middle.
		sides: {
			count: signs.length,
			at: (clock) => (clock < TOUR.japanese ? 2 : clock < TOUR.korean ? 1 : 0),
		},
		frame: () => ({ parts }),
	};
}
