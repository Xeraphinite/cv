import {
	bar,
	box,
	compose,
	type Matrix,
	place,
	prism,
	turn,
	type Vec,
} from "./render";
import {
	black,
	clamp,
	during,
	grey,
	mix,
	roundedRectangle,
	type Scene,
	white,
} from "./scene";

// Strokes as left, bottom, right and top on a grid of ten. The Chinese 工 and
// the kana エ are the same drawing, which is half the fun of the languages.
const glyphs: Record<string, [number, number, number, number][]> = {
	中: [
		[2, 3.6, 8, 4.5],
		[2, 6.8, 8, 7.7],
		[2, 3.6, 2.9, 7.7],
		[7.1, 3.6, 8, 7.7],
		[4.5, 1.2, 5.5, 9],
	],
	工: [
		[2, 7.1, 8, 8],
		[4.5, 2.6, 5.5, 8],
		[1.5, 1.8, 8.5, 2.7],
	],
	ヨ: [
		[2.4, 7.2, 7.6, 8.1],
		[2.8, 4.6, 7.6, 5.5],
		[2.2, 1.9, 7.6, 2.8],
		[6.7, 1.9, 7.6, 8.1],
	],
	가: [
		[1.4, 6.8, 5, 7.7],
		[4.1, 2.6, 5, 7.7],
		[6.4, 1.2, 7.3, 8.9],
		[7.3, 4.6, 8.8, 5.5],
	],
	모: [
		[2.6, 4.8, 7.4, 5.7],
		[2.6, 7.5, 7.4, 8.4],
		[2.6, 4.8, 3.5, 8.4],
		[6.5, 4.8, 7.4, 8.4],
		[4.5, 2.4, 5.5, 4.8],
		[1.4, 1.6, 8.6, 2.5],
	],
};

/** Building blocks in Chinese, Japanese and Korean that roll to a new side. */
export function blocks(): Scene {
	const cube = box(1.1, 1.1, 1.1);
	const carve = (glyph: string) =>
		glyphs[glyph].flatMap(([left, bottom, right, top]) =>
			prism(
				[
					[(left - 5) * 0.1, (bottom - 5) * 0.1],
					[(right - 5) * 0.1, (bottom - 5) * 0.1],
					[(right - 5) * 0.1, (top - 5) * 0.1],
					[(left - 5) * 0.1, (top - 5) * 0.1],
				],
				0.05,
			),
		);
	const towers = [
		{ at: [-0.66, 0.55, 0.1], twist: 0.12, glyphs: "中工" },
		{ at: [0.72, 0.55, 0], twist: -0.2, glyphs: "ヨ工" },
		{ at: [0.02, 1.65, 0.04], twist: 0.3, glyphs: "가모" },
	].map((tower) => {
		const [front, side] = [...tower.glyphs].map(carve);
		return { ...tower, sides: [front, side, front, side] };
	});
	const lap = 2.4;

	return {
		span: 4.7,
		center: [0, 1.15, 0],
		period: lap,
		frame(_, clock) {
			const round = Math.floor(clock / lap);
			return {
				parts: towers.flatMap(({ at, twist, sides }, i) => {
					// They turn a quarter one after another, with a small hop.
					const from = i * 0.22;
					const share = during((clock / lap) % 1, from, from + 0.34);
					const hop = Math.sin(share * Math.PI) * (i === 2 ? 0.22 : 0.08);
					const matrix = compose(
						place(at[0], at[1] + hop, at[2]),
						turn("y", twist - ((round + share) * Math.PI) / 2),
					);
					return [
						{ mesh: cube, tone: i === 1 ? grey / 2 : white, matrix },
						...sides.map((mesh, side) => ({
							mesh,
							tone: black,
							matrix: compose(
								matrix,
								compose(turn("y", (side * Math.PI) / 2), place(0, 0, 0.56)),
							),
						})),
					];
				}),
			};
		},
	};
}

/** A clapperboard that marks the take. */
export function clapper(): Scene {
	const slate = box(2.9, 1.36, 0.16);
	const stick = box(2.9, 0.34, 0.16);
	const stripe = prism(
		[
			[-0.24, -0.17],
			[0.02, -0.17],
			[0.24, 0.17],
			[-0.02, 0.17],
		],
		0.18,
	);
	const rule = box(2.5, 0.05, 0.18);
	const post = box(0.05, 0.5, 0.18);
	const board = turn("x", -0.12);
	const lap = 1.5;

	return {
		span: 5,
		center: [0, 1.3, 0],
		period: lap,
		frame(_, clock) {
			const t = (clock / lap) % 1;
			// Opens slowly, snaps shut, bounces once, then rests ajar.
			const open =
				0.34 +
				0.2 * during(t, 0, 0.35) -
				0.54 * during(t, 0.38, 0.45) +
				0.1 * Math.sin(clamp((t - 0.45) / 0.14) * Math.PI) +
				0.34 * during(t, 0.68, 1);
			const striped = (origin: Matrix) => [
				{
					mesh: stick,
					tone: white,
					matrix: compose(origin, place(1.45, 0.17, 0)),
				},
				...[0, 1, 2, 3, 4].map((i) => ({
					mesh: stripe,
					tone: black,
					matrix: compose(origin, place(0.35 + i * 0.56, 0.17, 0)),
				})),
			];
			return {
				parts: [
					{
						mesh: slate,
						tone: white,
						matrix: compose(board, place(0, 0.7, 0)),
					},
					...striped(compose(board, place(-1.45, 1.38, 0))),
					...striped(
						compose(board, compose(place(-1.45, 1.74, 0), turn("z", open))),
					),
					{
						mesh: rule,
						tone: black,
						matrix: compose(board, place(0, 0.72, 0)),
					},
					...[-0.42, 0.42].map((x) => ({
						mesh: post,
						tone: black,
						matrix: compose(board, place(x, 0.42, 0)),
					})),
				],
			};
		},
	};
}
