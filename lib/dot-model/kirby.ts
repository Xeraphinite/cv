import {
	circle,
	compose,
	lathe,
	type Matrix,
	type Part,
	place,
	prism,
	stretch,
	turn,
	type Vec,
} from "./render";
import { grey, type Scene, solid, white } from "./scene";

const lap = Math.PI * 2;

const globe = (steps: number, rows: number) =>
	lathe(
		Array.from({ length: rows + 1 }, (_, i): [number, number] => {
			const a = (i / rows - 0.5) * Math.PI;
			return [Math.cos(a), Math.sin(a)];
		}),
		steps,
	);
const body = globe(26, 13);
const limb = globe(14, 8);

const oval = (x: number, y: number, depth: number) =>
	prism(
		circle(0, 0, 1, 20).map(([a, b]): [number, number] => [a * x, b * y]),
		depth,
	);
const eye = oval(0.095, 0.25, 0.05);
const shine = oval(0.05, 0.095, 0.05);
const cheek = oval(0.15, 0.075, 0.03);
// An open smile: flat on top, round below.
const mouth = prism(
	Array.from({ length: 13 }, (_, i): [number, number] => {
		const a = Math.PI + (i / 12) * Math.PI;
		return [Math.cos(a) * 0.15, Math.sin(a) * 0.17];
	}),
	0.05,
);
const tongue = oval(0.075, 0.045, 0.05);

/** A spot on the unit ball, given the way it looks sideways and up. */
const spot = (across: number, up: number, lift = 0): Matrix =>
	compose(turn("y", across), compose(turn("x", -up), place(0, 0, 1 + lift)));

const starShape = (angle: number) =>
	0.56 + 0.44 * (0.5 + 0.5 * Math.cos(angle * 5)) ** 1.7;
const star = lathe(
	[
		[0, -0.3],
		[1.5, -0.24],
		[1.94, -0.1],
		[2.02, 0],
		[1.94, 0.1],
		[1.5, 0.24],
		[0, 0.34],
	],
	60,
	starShape,
);

const lump = (at: Vec, size: Vec, lean: number, out = 0): Matrix =>
	compose(
		place(...at),
		compose(turn("z", lean), compose(turn("x", out), stretch(...size))),
	);

/** Kirby himself, one unit wide on each side, with his arms where they are put. */
export function kirbyAt(
	hero: Matrix,
	{
		left = lump([-0.9, 0.52, 0.1], [0.27, 0.42, 0.28], 0.75),
		right = lump([0.95, -0.22, 0.28], [0.26, 0.4, 0.28], 0.6),
	}: { left?: Matrix; right?: Matrix } = {},
): Part[] {
	const add = (mesh: Part["mesh"], tone: number, matrix: Matrix): Part => ({
		mesh,
		tone,
		matrix: compose(hero, matrix),
	});
	return [
		add(body, white, place(0, 0, 0)),
		add(limb, white, left),
		add(limb, white, right),
		add(
			limb,
			grey * 1.9,
			lump([-0.55, -0.74, 0.74], [0.34, 0.5, 0.3], 0.45, 0.5),
		),
		add(
			limb,
			grey * 1.9,
			lump([0.66, -0.66, 0.66], [0.34, 0.5, 0.3], -0.6, 0.5),
		),
		...[-1, 1].flatMap((side) => [
			add(eye, solid, spot(side * 0.2, 0.2)),
			add(shine, white, spot(side * 0.2, 0.33, 0.03)),
			add(cheek, grey * 1.6, spot(side * 0.52, -0.09)),
		]),
		add(mouth, solid, spot(0, -0.09)),
		add(tongue, grey, spot(0, -0.2, 0.03)),
	];
}

/** An arm of Kirby: where it is, and how far it is raised. */
export const kirbyArm = (at: Vec, lean: number) =>
	lump(at, [0.27, 0.42, 0.28], lean);

/** Kirby rides a Warp Star. On a visit it swoops and he waves. */
export function kirby(): Scene {
	const beat = 2.6;
	const facing = turn("y", 0.62);

	return {
		center: [0, 1.36, 0],
		period: beat,
		frame(progress, clock) {
			const phase = (clock / beat) * lap;
			const swing = Math.sin(phase) * progress;
			const wave = Math.sin(phase * 4) * progress;
			const lift = 0.42 + Math.sin(phase * 2) * 0.1 * progress;
			const ride = compose(
				facing,
				compose(
					place(0, lift, 0),
					compose(turn("z", swing * 0.16), turn("x", 0.16)),
				),
			);
			const hero = compose(
				ride,
				compose(
					place(0, 1.24, -0.12),
					compose(turn("z", swing * 0.07), turn("x", -0.2)),
				),
			);
			return {
				parts: [
					{
						mesh: star,
						tone: grey * 0.6,
						// One point towards the reader.
						matrix: compose(ride, turn("y", -Math.PI / 2)),
					},
					// One arm waves, the other holds on.
					...kirbyAt(hero, {
						left: kirbyArm([-0.9, 0.52, 0.1], 0.75 + wave * 0.3),
					}),
				],
			};
		},
	};
}
