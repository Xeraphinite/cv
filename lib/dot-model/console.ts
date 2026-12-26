import {
	bar,
	box,
	circle,
	compose,
	type Part,
	place,
	prism,
	turn,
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

/** Nintendo Switch 2 on its stand. The Joy-Con 2 pull off sideways and snap back. */
export function switch2(): Scene {
	const tablet = box(3.5, 2.0, 0.24);
	const glass = box(3.36, 1.86, 0.03);
	// One long side is rounded, as on the real controllers.
	const shell = (side: number) =>
		prism(
			[
				[-0.34, -1],
				[0.02, -1],
				...Array.from({ length: 7 }, (_, i): [number, number] => {
					const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
					return [-0.06 + Math.cos(a) * 0.4, -0.6 + Math.sin(a) * 0.4];
				}),
				...Array.from({ length: 7 }, (_, i): [number, number] => {
					const a = (i / 6) * (Math.PI / 2);
					return [-0.06 + Math.cos(a) * 0.4, 0.6 + Math.sin(a) * 0.4];
				}),
				[0.02, 1],
				[-0.34, 1],
			].map(([x, y]): [number, number] => [x * side, y]),
			0.28,
		);
	const shells = [shell(-1), shell(1)];
	const ring = bar(0.26, 0.26, 0.05, 22);
	const stick = bar(0.16, 0.19, 0.17, 18);
	const button = bar(0.065, 0.06, 0.06, 10);
	const small = box(0.12, 0.05, 0.05);
	const stand = box(2.6, 0.14, 1.1);
	const out = turn("x", Math.PI / 2);
	// The console's own mark: two controllers, then a 2.
	const half = prism(roundedRectangle(0.25, 0.5, 0.2), 0.05, [
		roundedRectangle(0.15, 0.4, 0.12),
	]);
	const full = prism(roundedRectangle(0.25, 0.5, 0.2), 0.05);
	const dot = prism(circle(0, 0, 0.085, 12), 0.05);
	const two = prism(
		[
			[-0.34, -0.5],
			[0.36, -0.5],
			[0.36, -0.28],
			[0, -0.28],
			[0.3, 0.02],
			[0.36, 0.2],
			[0.26, 0.41],
			[0.02, 0.5],
			[-0.22, 0.43],
			[-0.35, 0.22],
			[-0.12, 0.17],
			[-0.04, 0.28],
			[0.06, 0.28],
			[0.11, 0.19],
			[0.07, 0.07],
			[-0.34, -0.31],
		],
		0.05,
	);
	const beat = 2.2;

	return {
		span: 6.1,
		center: [0, 1.0, 0],
		period: beat,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			const apart =
				(during(t, 0.05, 0.4) - during(t, 0.62, 0.72)) * 0.36 * progress;
			const body = compose(
				turn("y", 0.5),
				compose(place(0, 1.02, 0), turn("x", -0.3)),
			);
			const add = (
				mesh: Part["mesh"],
				tone: number,
				x: number,
				y: number,
				z: number,
				spin = place(0, 0, 0),
			): Part => ({
				mesh,
				tone,
				matrix: compose(body, compose(place(x, y, z), spin)),
			});
			const left = -2.09 - apart;
			const right = 2.09 + apart;
			const controls = (x: number, y: number) =>
				[
					[0, 0.15],
					[0.15, 0],
					[0, -0.15],
					[-0.15, 0],
				].map(([a, b]) => add(button, white, x + a, y + b, 0.13, out));
			return {
				parts: [
					{
						mesh: stand,
						tone: grey,
						matrix: compose(turn("y", 0.5), place(0, 0.07, -0.42)),
					},
					add(tablet, black, 0, 0, 0),
					add(glass, solid, 0, 0, 0.12),
					add(half, paper, -0.72, 0, 0.14),
					add(dot, paper, -0.72, 0.18, 0.15),
					add(full, paper, -0.12, 0, 0.14),
					add(dot, solid, -0.12, -0.1, 0.17),
					add(two, paper, 0.72, 0, 0.14),
					add(shells[0], black, left, 0, 0),
					add(shells[1], black, right, 0, 0),
					// The rings under the sticks carry the only colour.
					add(ring, paper, left - 0.02, 0.45, 0.13, out),
					add(stick, solid, left - 0.02, 0.45, 0.16, out),
					add(ring, paper, right + 0.02, -0.2, 0.13, out),
					add(stick, solid, right + 0.02, -0.2, 0.16, out),
					...controls(left - 0.02, -0.15),
					...controls(right + 0.02, 0.42),
					add(small, white, left + 0.2, 0.84, 0.15),
					add(small, white, right - 0.2, 0.84, 0.15),
				],
			};
		},
	};
}
