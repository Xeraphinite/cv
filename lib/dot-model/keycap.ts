import {
	circle,
	compose,
	identity,
	lathe,
	type Part,
	place,
	prism,
	stretch,
	turn,
} from "./render";
import {
	during,
	grey,
	mix,
	paper,
	roundedRectangle,
	type Scene,
	solid,
	white,
} from "./scene";

const flat = turn("x", -Math.PI / 2);
// Leans towards the reader, so that the face can be read.
const facing = compose(turn("y", 0.56), turn("x", 0.36));
const square = (angle: number) =>
	(Math.abs(Math.cos(angle)) ** 5 + Math.abs(Math.sin(angle)) ** 5) ** (-1 / 5);
const body = lathe(
	[
		[1.12, 0],
		[1.14, 0.12],
		[1.08, 0.3],
		[0.86, 0.98],
		[0.8, 1.04],
		[0, 1.04],
	],
	48,
	square,
);
const base = prism(roundedRectangle(1.28, 1.28, 0.3), 0.16);
const dish = prism(roundedRectangle(0.7, 0.68, 0.22), 0.03);
const eye = prism(circle(0, 0, 0.125, 20), 0.05);
const arc = (radius: number) =>
	Array.from({ length: 13 }, (_, i): [number, number] => {
		const angle = Math.PI + (i / 12) * Math.PI;
		return [Math.cos(angle) * radius, Math.sin(angle) * radius];
	});
// The u, open at the top, as one outline.
const mouth = prism(
	[
		[-0.24, 0.04],
		...arc(0.24),
		[0.24, 0.04],
		[0.1, 0.04],
		...arc(0.1).reverse(),
		[-0.1, 0.04],
	],
	0.05,
);

/**
 * The site's icon as a solid: a keycap that reads ü, for Key and Keyou.
 * It goes down twice when visited. Under a finger it stays down with its eyes
 * shut, and when it jumps up again it has typed its letter. The flat versions
 * are `public/icon*.svg`.
 */
export function keycap(): Scene {
	return {
		center: [0, 0.6, 0],
		period: 1.5,
		once: true,
		isKey: true,
		frame(_, clock, { down, since } = { down: 0, since: 1 }) {
			const press = (at: number) =>
				during(clock, at, at + 0.1) * (1 - during(clock, at + 0.16, at + 0.34));
			const y =
				0.3 -
				0.2 * Math.min(1, press(0.08) + press(0.62)) * (1 - Math.max(0, down)) -
				0.25 * down;
			const blink = during(down, 0.4, 0.8);
			const on = (
				mesh: Part["mesh"],
				tone: number,
				height: number,
				x = 0,
				z = 0,
				shape = identity,
			): Part => ({
				mesh,
				tone,
				matrix: compose(
					facing,
					compose(place(x, height, z), compose(flat, shape)),
				),
			});
			const eyes = stretch(mix(1, 1.45, blink), mix(1, 0.3, blink), 1);
			// The letter leaves the key, rises and gets smaller, like a breath.
			const size =
				1.15 * during(since, 0, 0.14) * (1 - during(since, 0.45, 0.8));
			const rise = 1.7 + 0.55 * (1 - (1 - Math.min(1, since / 0.8)) ** 3);
			const typed = (mesh: Part["mesh"], x: number, up: number): Part => ({
				mesh,
				tone: solid,
				onPage: true,
				matrix: compose(
					place(x * size, rise + up * size, 0),
					stretch(size, size, size),
				),
			});
			return {
				parts: [
					on(base, grey * 2.2, 0.08),
					{ mesh: body, tone: white, matrix: compose(facing, place(0, y, 0)) },
					on(dish, paper, y + 1.055),
					on(eye, solid, y + 1.085, -0.44, -0.08, eyes),
					on(eye, solid, y + 1.085, 0.44, -0.08, eyes),
					on(mouth, solid, y + 1.085, 0, 0.06),
					...(size > 0.02
						? [
								typed(eye, -0.17, 0.27),
								typed(eye, 0.17, 0.27),
								typed(mouth, 0, 0),
							]
						: []),
				],
			};
		},
	};
}
