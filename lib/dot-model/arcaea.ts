import {
	box,
	compose,
	type Part,
	place,
	prism,
	ribbon,
	turn,
	type Vec,
} from "./render";
import { black, grey, paper, type Scene, solid } from "./scene";

const lap = Math.PI * 2;
const length = 5.2;
/** The track narrows, as on the screen. `far` runs from 0 at the reader to 1. */
const half = (far: number) => 2.35 - 1.75 * far;
const spread = (far: number) => half(far) / half(0);

/** Arcaea: a track of four lanes with notes on it and two arcs above it. */
export function arcaea(): Scene {
	const track = prism(
		[
			[-half(0), 0],
			[half(0), 0],
			[half(1), length],
			[-half(1), length],
		],
		0.12,
	);
	const lane = (n: number) =>
		prism(
			[
				[half(0) * n - 0.022, 0],
				[half(0) * n + 0.022, 0],
				[half(1) * n + 0.012, length],
				[half(1) * n - 0.012, length],
			],
			0.02,
		);
	const lanes = [-0.5, 0, 0.5].map(lane);
	const line = box(half(0) * 2 + 0.1, 0.06, 0.11);
	const sky = box(half(0) * 2 + 0.5, 0.045, 0.045);
	const bar = 3;
	// Beat, lane from the left, and whether the note floats.
	const notes: [number, number, boolean][] = [
		[0.12, 0, false],
		[0.3, 3, false],
		[0.44, 1.5, true],
		[0.6, 1, false],
		[0.78, 2, false],
		[0.92, 2.7, true],
	];
	const board = compose(turn("y", 0.675), turn("x", 0.42));
	const lay = turn("x", -Math.PI / 2);

	return {
		span: 6,
		center: [0, 0.66, 0],
		period: bar,
		frame(_, clock) {
			const now = (clock / bar) % 1;
			const near = 2.35;
			const on = (part: Part): Part => ({
				...part,
				matrix: compose(board, part.matrix ?? place(0, 0, 0)),
			});
			/** An arc weaves above its half of the track towards the reader. */
			const arc = (side: number) =>
				ribbon(
					Array.from({ length: 23 }, (_, i): Vec => {
						const far = 0.02 + (i / 22) * 0.92;
						const wave = (far * 0.75 + now + (side > 0 ? 0.12 : 0)) * lap;
						return [
							side * half(far) * (0.52 + 0.3 * Math.sin(wave)),
							(1.0 + 0.42 * Math.cos(wave)) * spread(far) ** 0.8,
							near - far * length,
						];
					}),
					0.34,
					0.2,
				);
			const parts: Part[] = [
				{
					mesh: track,
					tone: paper,
					matrix: compose(place(0, -0.06, near), lay),
				},
				...lanes.map((mesh) => ({
					mesh,
					tone: solid,
					matrix: compose(place(0, 0.005, near), lay),
				})),
				{ mesh: line, tone: solid, matrix: place(0, 0.04, near - 0.32) },
				{ mesh: sky, tone: black, matrix: place(0, 1.5, near - 0.32) },
				{ mesh: sky, tone: black, matrix: place(0, 1.66, near - 0.32) },
				{ mesh: arc(-1), tone: solid, matrix: place(0, 0, 0) },
				{ mesh: arc(1), tone: grey * 1.5, matrix: place(0, 0, 0) },
			];
			for (const [at, column, floats] of notes) {
				const far = 0.06 + ((at - now + 1) % 1) * 0.9;
				const width = (half(far) / 2) * (floats ? 0.95 : 0.84);
				parts.push({
					mesh: box(width, floats ? 0.09 : 0.07, 0.3 * spread(far) + 0.08),
					tone: floats ? grey * 2 : black,
					matrix: place(
						(half(far) / 2) * (column - 1.5),
						floats ? 1.5 * spread(far) ** 0.8 : 0.05,
						near - far * length,
					),
				});
			}
			return { parts: parts.map(on) };
		},
	};
}
