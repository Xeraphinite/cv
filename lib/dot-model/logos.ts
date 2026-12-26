import { box, compose, type Part, place, prism, turn } from "./render";
import { grey, paper, type Scene, solid } from "./scene";

type Outline = [number, number][];

const lap = Math.PI * 2;
const facing = turn("y", 0.5);
const lean = turn("x", -0.12);

/** Reads "x,y x,y" outlines. The first is the shape and the rest are holes. */
const read = (shape: string) =>
	shape
		.split("|")
		.map((loop) =>
			loop
				.split(" ")
				.map((point) => point.split(",").map(Number) as [number, number]),
		);

const letters = (shapes: string[], depth: number) =>
	shapes.map((shape) => {
		const [outline, ...holes] = read(shape);
		return prism(outline, depth, holes);
	});

// The crowned R on the cover of DJMAX RESPECT V, front faces only.
const crownShape: Outline = [
	[-0.71, 3.38],
	[-0.35, 3.17],
	[-0.03, 3.51],
	[0.33, 3.25],
	[0.69, 3.55],
	[0.69, 2.97],
	[-0.71, 2.8],
];
const bowlShape: Outline = [
	[-0.71, 2.63],
	[0.13, 1.4],
	[-0.71, 0],
];
const bowlHole: Outline = [
	[-0.47, 1.79],
	[-0.18, 1.38],
	[-0.47, 0.9],
];
const legShape: Outline = [
	[-0.48, 2.4],
	[0.53, 2.51],
	[0.71, 2.78],
	[0.71, 0.06],
	[0.01, 1.1],
	[0.17, 1.35],
	[0.44, 0.96],
	[0.44, 2.23],
	[-0.31, 2.15],
];

/** The emblem of DJMAX RESPECT V. The crown jumps on the beat. */
export function djmax(): Scene {
	const crown = prism(crownShape, 0.5);
	const letters: [Outline, Outline[]][] = [
		[bowlShape, [bowlHole]],
		[legShape, []],
	];
	const [bodies, faces] = [0.46, 0.03].map((depth) =>
		letters.map(([outline, holes]) => prism(outline, depth, holes)),
	);
	const beat = 0.5;

	return {
		span: 4.9,
		center: [0, 2.02, 0],
		period: beat * 4,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			const jump = 4 * t * (1 - t) * progress;
			const land = Math.max(0, 1 - t * 5) * progress;
			const side = Math.floor(clock / beat) % 2 ? 1 : -1;
			const stand = compose(facing, place(0, 0.1 - land * 0.05, 0));
			return {
				logo: true,
				parts: [
					{
						mesh: crown,
						// Yellow in the logo.
						tone: grey,
						matrix: compose(
							stand,
							compose(
								place(0, 3 + jump * 0.4, 0),
								compose(turn("z", side * jump * 0.13), place(0, -3, 0)),
							),
						),
					},
					...bodies.map((mesh): Part => ({ mesh, tone: paper, matrix: stand })),
					...[1, -1].flatMap((front) =>
						faces.map(
							(mesh): Part => ({
								mesh,
								tone: solid,
								matrix: compose(stand, place(0, 0, front * 0.235)),
							}),
						),
					),
				],
			};
		},
	};
}

/** Rounds the corners that have a radius: [x, y, radius]. */
function rounded(corners: [number, number, number?][]): Outline {
	return corners.flatMap(([x, y, r], i): Outline => {
		if (!r) return [[x, y]];
		const [ax, ay] = corners[(i + corners.length - 1) % corners.length];
		const [bx, by] = corners[(i + 1) % corners.length];
		const a = Math.hypot(ax - x, ay - y);
		const b = Math.hypot(bx - x, by - y);
		const from: [number, number] = [
			x + ((ax - x) / a) * r,
			y + ((ay - y) / a) * r,
		];
		const to: [number, number] = [
			x + ((bx - x) / b) * r,
			y + ((by - y) / b) * r,
		];
		return [0, 0.25, 0.5, 0.75, 1].map((t) => [
			(1 - t) ** 2 * from[0] + 2 * t * (1 - t) * x + t ** 2 * to[0],
			(1 - t) ** 2 * from[1] + 2 * t * (1 - t) * y + t ** 2 * to[1],
		]);
	});
}

const c = 0.36;
// The EZ2ON REBOOT : R wordmark. Small letters are one unit high.
const ez2onShapes: { at: number; outline: Outline; hole?: Outline }[] = [
	{
		at: 0,
		outline: rounded([
			[0, 0, c],
			[1.15, 0, 0.06],
			[1.15, 0.3],
			[0.36, 0.3],
			[0.36, 0.36],
			[1.12, 0.36],
			[1.12, 0.64],
			[0.36, 0.64],
			[0.36, 0.7],
			[1.15, 0.7],
			[1.15, 1, 0.06],
			[0, 1, c],
		]),
	},
	{
		at: 1.55,
		outline: rounded([
			[0, 0, 0.28],
			[1.15, 0, 0.06],
			[1.15, 0.31],
			[0.52, 0.31],
			[1.15, 0.7, 0.12],
			[1.15, 1, 0.28],
			[0, 1, 0.06],
			[0, 0.68],
			[0.66, 0.68],
			[0, 0.3, 0.12],
		]),
	},
	{
		at: 3.1,
		outline: rounded([
			[0, -0.52, 0.06],
			[1.16, -0.52, 0.06],
			[1.16, -0.18],
			[0.34, -0.18],
			[0.34, 0.34],
			[1.16, 0.34, c],
			[1.16, 1.52, c],
			[0, 1.52, 0.06],
			[0, 1.18],
			[0.82, 1.18],
			[0.82, 0.68],
			[0, 0.68, c],
		]),
	},
	{
		at: 4.65,
		outline: rounded([
			[0, 0, c],
			[1.16, 0, c],
			[1.16, 1, c],
			[0, 1, c],
		]),
		hole: [
			[0.32, 0.31],
			[0.86, 0.31],
			[0.86, 0.69],
			[0.32, 0.69],
		],
	},
	{
		at: 6.2,
		outline: rounded([
			[0, 0, 0.06],
			[0.34, 0, 0.06],
			[0.34, 0.68],
			[0.82, 0.68],
			[0.82, 0, 0.06],
			[1.16, 0, 0.06],
			[1.16, 1, c],
			[0, 1, c],
		]),
	},
];

/** The EZ2ON wordmark as solid letters. The tall 2 leads the beat. */
export function ez2on(): Scene {
	const solids = ez2onShapes.map(({ outline, hole }) =>
		[0.5, 0.06].map((depth) => prism(outline, depth, hole ? [hole] : [])),
	);
	const beat = 1.7;

	return {
		span: 8,
		center: [0, 1.06, 0],
		period: beat,
		frame(progress, clock) {
			const phase = (clock / beat) * lap;
			return {
				parts: solids.flatMap(([body, face], i): Part[] => {
					// A jump that starts at the 2 and runs outwards.
					const delay = Math.abs(i - 2) * 0.55;
					const jump = Math.max(0, Math.sin(phase * 2 - delay)) * progress;
					const at = compose(
						facing,
						place(ez2onShapes[i].at - 3.68, 0.56 + jump * 0.42, 0),
					);
					// White faces on black sides, like the outlines in the logo.
					return [
						{ mesh: body, tone: solid, matrix: at },
						{
							mesh: face,
							tone: paper,
							matrix: compose(at, place(0, 0, 0.27)),
						},
					];
				}),
			};
		},
	};
}
