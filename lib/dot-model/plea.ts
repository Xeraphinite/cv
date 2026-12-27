import {
	circle,
	compose,
	identity,
	lathe,
	type Matrix,
	type Part,
	place,
	prism,
	turn,
} from "./render";
import { during, grey, paper, type Scene, solid, white } from "./scene";
const lap = Math.PI * 2;
const body = lathe(
	Array.from({ length: 17 }, (_, i): [number, number] => {
		const a = (i / 16 - 0.5) * Math.PI;
		return [Math.cos(a), Math.sin(a)];
	}),
	32,
);
const oval = (x: number, y: number, depth: number) =>
	prism(
		circle(0, 0, 1, 26).map(([a, b]): [number, number] => [a * x, b * y]),
		depth,
	);
const arc = (r: number, from: number, to: number, w: number, depth: number) => {
	const n = 9;
	const at = (i: number, q: number): [number, number] => {
		const a = from + ((to - from) * i) / n;
		return [Math.cos(a) * q, Math.sin(a) * q];
	};
	return prism(
		[
			...Array.from({ length: n + 1 }, (_, i) => at(i, r + w / 2)),
			...Array.from({ length: n + 1 }, (_, i) => at(n - i, r - w / 2)),
		],
		depth,
	);
};
const eye = oval(0.27, 0.3, 0.05),
	shine = oval(0.105, 0.115, 0.05),
	spark = oval(0.055, 0.06, 0.05);
const brow = arc(0.3, 0.92, Math.PI - 0.92, 0.075, 0.06);
const mouth = arc(0.17, 0.35, Math.PI - 0.35, 0.075, 0.06);
const spot = (across: number, up: number, lift = 0): Matrix =>
	compose(turn("y", across), compose(turn("x", -up), place(0, 0, 1 + lift)));
/** The pleading face as a ball. On a visit it rolls over once and looks up again. */
export function plea(): Scene {
	const beat = 1.9;
	return {
		center: [0, 1, 0],
		period: beat,
		once: true,
		frame(_, clock) {
			const t = during(clock, 0.05, 1.25);
			const hop =
				Math.sin(Math.min(1, Math.max(0, (clock - 1.25) / 0.4)) * Math.PI) *
				0.14;
			const at = compose(
				place(0, 1 + hop, 0),
				compose(turn("y", 0.62), turn("x", -0.34 - t * lap)),
			);
			const on = (mesh: Part["mesh"], tone: number, m: Matrix): Part => ({
				mesh,
				tone,
				matrix: compose(at, m),
			});
			return {
				parts: [
					on(body, grey * 0.35, identity),
					...[-1, 1].flatMap((s) => [
						on(eye, solid, spot(s * 0.36, 0.06)),
						on(
							shine,
							paper,
							compose(spot(s * 0.36, 0.06, 0.05), place(0.1, 0.11, 0)),
						),
						on(
							spark,
							paper,
							compose(spot(s * 0.36, 0.06, 0.05), place(-0.11, -0.12, 0)),
						),
						on(
							brow,
							solid,
							compose(spot(s * 0.43, 0.36), turn("z", s * -0.32)),
						),
					]),
					on(mouth, solid, compose(spot(0, -0.5), place(0, -0.08, 0))),
				],
			};
		},
	};
}
