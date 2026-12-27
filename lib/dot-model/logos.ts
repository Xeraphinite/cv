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
