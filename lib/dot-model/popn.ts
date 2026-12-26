import {
	bar,
	box,
	circle,
	compose,
	identity,
	lathe,
	type Matrix,
	type Part,
	place,
	prism,
	stretch,
	turn,
} from "./render";
import {
	black,
	grey,
	mix,
	paper,
	roundedRectangle,
	type Scene,
	solid,
	white,
} from "./scene";

const lap = Math.PI * 2;
/** Turns a front face towards the reader. */
const facing = turn("y", 0.5);

// A bun in three slices. The white slice is the mouth.
const lower = lathe([
	[0, -0.86],
	[0.42, -0.84],
	[0.74, -0.7],
	[0.93, -0.47],
	[1, -0.2],
	[0.96, -0.2],
]);
const mouth = lathe([
	[0.96, -0.2],
	[0.965, 0],
	[0.95, 0.12],
]);
const upper = lathe([
	[0.95, 0.12],
	[1, 0.12],
	[0.97, 0.32],
	[0.86, 0.5],
	[0.66, 0.64],
	[0.38, 0.72],
	[0, 0.75],
]);
const eye = prism(circle(0, 0, 0.17, 18), 0.06);
const pupil = prism(circle(0, 0, 0.1, 14), 0.08);

/** One Pop-kun: a flat round body, a white band for a mouth and two eyes. */
export function popKun(at: Matrix, tone: number): Part[] {
	return [
		{ mesh: lower, tone, matrix: at },
		{ mesh: mouth, tone: paper, matrix: at },
		{ mesh: upper, tone, matrix: at },
		...[-1, 1].flatMap((side) => {
			const face = compose(
				at,
				compose(
					turn("y", side * 0.33),
					compose(place(0, 0.37, 0.96), turn("x", -0.42)),
				),
			);
			return [
				{ mesh: eye, tone: paper, matrix: face },
				{ mesh: pupil, tone: solid, matrix: compose(face, place(0, 0, 0.03)) },
			];
		}),
	];
}

/** Two Pop-kun in a pile that sways from side to side. */
export function popkun(): Scene {
	const beat = 0.9;

	return {
		span: 4.4,
		center: [0, 1.5, 0],
		period: beat,
		frame(progress, clock) {
			const phase = (clock / beat) * lap;
			const low = Math.sin(phase) * progress;
			const high = Math.sin(phase - 0.7) * progress;
			// The body is lowest and widest at the ends of the swing.
			const squash = (1 - Math.cos(phase * 2)) * 0.035 * progress;
			const body = (x: number, y: number, size: number, lean: number) =>
				compose(
					facing,
					compose(
						place(x, y, 0),
						compose(
							turn("z", lean),
							stretch(
								size * (1 + squash),
								size * (1 - squash * 1.6),
								size * (1 + squash),
							),
						),
					),
				);
			return {
				parts: [
					...popKun(body(low * 0.34, 0.95, 1.08, -low * 0.1), grey * 2),
					...popKun(body(high * 0.6, 2.42, 0.92, -high * 0.2), grey * 0.5),
				],
			};
		},
	};
}

/** pop'n music: nine big buttons in two rows, a screen of falling Pop-kun. */
export function popn(): Scene {
	const base = box(2.3, 1.5, 1.1);
	const step = box(2.5, 0.16, 1.3);
	const deck = prism(
		[
			[-1.62, -0.62],
			[1.62, -0.62],
			[1.62, 0.2],
			[1.25, 0.72],
			[-1.25, 0.72],
			[-1.62, 0.2],
		],
		0.3,
	);
	const rim = bar(0.225, 0.225, 0.07, 20);
	const cap = lathe(
		[
			[0.185, 0],
			[0.18, 0.09],
			[0.13, 0.15],
			[0, 0.175],
		],
		20,
	);
	const head = box(2.3, 1.75, 0.6);
	const screen = box(1.86, 1.36, 0.06);
	const lane = box(1.02, 1.36, 0.04);
	const note = prism(roundedRectangle(0.09, 0.055, 0.05), 0.05);
	const sign = prism(roundedRectangle(1.02, 0.36, 0.3), 0.36);
	const ear = prism(circle(0, 0, 0.42, 24), 0.4);
	const horn = prism(circle(0, 0, 0.26, 20), 0.06);
	const band = box(1.4, 0.13, 0.04);

	// Low numbers are the front row, seen from the player's left.
	const spots = Array.from({ length: 9 }, (_, i): [number, number] => [
		(i - 4) * 0.3,
		i % 2 ? -0.3 : 0.27,
	]);
	const tones = [
		white,
		0.12,
		grey * 1.5,
		black,
		0.5,
		black,
		grey * 1.5,
		0.12,
		white,
	];
	const chart = "4 2 6 13 5 7 08 4 35 1 7 26".split(" ");
	const beat = 0.21;
	const table = compose(place(0, 1.62, 0.95), turn("x", 0.24));
	const glass = compose(place(0, 2.62, 0.08), turn("x", -0.2));

	return {
		span: 5.7,
		center: [0, 1.95, 0.3],
		period: beat * chart.length,
		frame(progress, clock) {
			const now = clock / beat;
			const push = Math.max(0, 1 - (now % 1) * 1.4) * progress;
			const keys = chart[Math.floor(now) % chart.length];
			const parts: Part[] = [
				{ mesh: step, tone: black, matrix: place(0, 0.08, 0) },
				{ mesh: base, tone: white, matrix: place(0, 0.85, 0) },
				{
					mesh: deck,
					tone: white,
					matrix: compose(table, turn("x", -Math.PI / 2)),
				},
				{ mesh: head, tone: white, matrix: glass },
				{
					mesh: screen,
					tone: grey,
					matrix: compose(glass, place(0, 0.02, 0.31)),
				},
				{
					mesh: lane,
					tone: solid,
					matrix: compose(glass, place(0, 0.02, 0.34)),
				},
				{ mesh: sign, tone: white, matrix: place(0, 3.82, -0.12) },
				{ mesh: band, tone: solid, matrix: place(0, 3.82, 0.08) },
				...[-1, 1].flatMap((side) => [
					{ mesh: ear, tone: white, matrix: place(side * 1.12, 3.66, -0.12) },
					{ mesh: horn, tone: solid, matrix: place(side * 1.12, 3.66, 0.1) },
				]),
				...spots.flatMap(([x, z], i): Part[] => {
					const down = keys.includes(String(i)) ? push : 0;
					return [
						{
							mesh: rim,
							tone: solid,
							matrix: compose(table, place(x, 0.14, z)),
						},
						{
							mesh: cap,
							tone: mix(tones[i], black, down),
							matrix: compose(table, place(x, 0.2 - 0.09 * down, z)),
						},
					];
				}),
			];
			// Each note reaches the bottom line on the beat that presses its key.
			for (let ahead = 0; ahead < 7; ahead++) {
				const step = Math.floor(now) + ahead + 1;
				const height = (step - now) * 0.2 - 0.6;
				if (height > 0.62) continue;
				for (const digit of chart[step % chart.length]) {
					parts.push({
						mesh: note,
						tone: white,
						matrix: compose(
							glass,
							place((Number(digit) - 4) * 0.108, height, 0.38),
						),
					});
				}
			}
			return {
				parts: parts.map((part) => ({
					...part,
					matrix: compose(turn("y", 0.12), part.matrix ?? identity),
				})),
			};
		},
	};
}
