import {
	bar,
	box,
	circle,
	compose,
	lathe,
	type Matrix,
	type Mesh,
	type Part,
	place,
	prism,
	type Puff,
	stretch,
	turn,
	type Vec,
} from "./render";
import {
	black,
	grey,
	mix,
	roundedRectangle,
	type Scene,
	smooth,
	solid,
	white,
} from "./scene";

/*
 * What the six languages of the owner have on the table. "Have you eaten?" is a
 * greeting in all of them, and the dishes tell them apart better than letters.
 */

const lap = Math.PI * 2;

const globe = (steps: number, rows: number) =>
	lathe(
		Array.from({ length: rows + 1 }, (_, i): [number, number] => {
			const a = (i / rows - 0.5) * Math.PI;
			return [Math.cos(a), Math.sin(a)];
		}),
		steps,
	);
const lump = globe(16, 9);

const at = (mesh: Mesh, tone: number, ...steps: Matrix[]): Part => ({
	mesh,
	tone,
	matrix: steps.reduceRight((inner, outer) => compose(outer, inner)),
});

/** Steam goes up from a place, wider and thinner. */
const steam = (
	clock: number,
	[x, y, z]: Vec,
	strength: number,
	count = 5,
): Puff[] =>
	Array.from({ length: count }, (_, i) => {
		const t = (clock / 2.4 + i / count) % 1;
		return {
			at: [
				x + Math.sin(t * 5 + i * 2.1) * 0.22 + ((i % 3) - 1) * 0.45,
				y + t * 1.5,
				z + (((i * 2) % 3) - 1) * 0.3,
			],
			radius: 0.16 + t * 0.3,
			opacity: strength * Math.sin(t * Math.PI),
		};
	});

/** The way that a flat fan of things has to turn to be seen from the front. */
const facing = turn("y", 0.55);

/** Mandarin: candied haws, stuck into a bundle of straw as in the streets of Beijing. */
export function haws(): Scene {
	const stick = bar(0.05, 0.05, 1, 8);
	const shine = globe(10, 6);
	const bundle = lathe(
		[
			[0, 0],
			[0.78, 0],
			[0.66, 0.34],
			[0.8, 0.7],
			[0.95, 0.86],
			[0, 0.92],
		],
		24,
		(a) => 0.95 + 0.05 * Math.cos(a * 12),
	);
	const cord = lathe(
		[
			[0.6, 0.26],
			[0.74, 0.3],
			[0.74, 0.42],
			[0.6, 0.46],
		],
		24,
	);
	const skewers = [
		{ lean: 0.62, from: 1.35, count: 4, size: 0.43 },
		{ lean: -0.6, from: 1.35, count: 4, size: 0.43 },
		{ lean: 0.01, from: 1.42, count: 5, size: 0.46 },
	];
	const period = 2.4;

	return {
		center: [0, 2, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			return {
				parts: [
					at(bundle, grey * 0.4, place(0, 0, 0)),
					at(cord, black, place(0, 0, 0)),
					...skewers.flatMap(({ lean, from, count, size }, i) => {
						const sway = Math.sin(phase + i * 1.4) * 0.06 * progress;
						const base = compose(
							facing,
							compose(
								place(0, 0.2, i === 2 ? 0.1 : -0.1),
								turn("z", lean + sway),
							),
						);
						const last = from + (count - 1) * size * 1.62;
						return [
							at(stick, grey * 1.4, base, stretch(1, last + size * 1.7, 1)),
							...Array.from({ length: count }, (_, j) => {
								const middle = compose(
									base,
									place(0, from + j * size * 1.62, 0),
								);
								const glint = Math.sin(phase * 2 + j) * 0.4 * progress;
								return [
									at(
										lump,
										black * 0.8,
										middle,
										stretch(size, size * 0.92, size),
									),
									// The light on the sugar moves when they sway.
									at(
										shine,
										-3,
										middle,
										turn("y", -0.5 + glint),
										turn("x", -0.55),
										place(0, 0, size * 0.96),
										stretch(size * 0.34, size * 0.2, 0.06),
									),
								];
							}).flat(),
						];
					}),
				],
			};
		},
	};
}

/** Cantonese: a steamer of dim sum that opens. */
export function dimsum(): Scene {
	const wall = (radius: number, height: number) =>
		lathe(
			[
				[radius - 0.13, 0],
				[radius, 0],
				[radius, height],
				[radius - 0.13, height],
				[radius - 0.13, 0.16],
				[0, 0.16],
			],
			36,
		);
	const tier = wall(1.7, 0.62);
	const hoop = lathe(
		[
			[1.7, 0],
			[1.75, 0],
			[1.75, 0.13],
			[1.7, 0.13],
		],
		36,
	);
	const lid = lathe(
		[
			[0, 0.02],
			[1.7, 0.02],
			[1.74, 0.2],
			[1.62, 0.32],
			[1.1, 0.52],
			[0, 0.6],
		],
		36,
	);
	const strip = box(3.1, 0.03, 0.07);
	const knob = lathe(
		[
			[0.12, 0],
			[0.12, 0.14],
			[0.24, 0.2],
			[0.2, 0.34],
			[0, 0.36],
		],
		14,
	);
	// Siu mai: an open purse with something on top.
	const purse = lathe(
		[
			[0, 0],
			[0.36, 0.02],
			[0.44, 0.22],
			[0.36, 0.42],
			[0.46, 0.56],
			[0.36, 0.52],
			[0, 0.5],
		],
		26,
		(a) => 1 + 0.06 * Math.cos(a * 9),
	);
	const roe = globe(10, 5);
	// Har gow: a shell with pleats.
	const shell = lathe(
		[
			[0, 0],
			[0.44, 0.04],
			[0.5, 0.18],
			[0.34, 0.36],
			[0.1, 0.46],
			[0, 0.46],
		],
		30,
		(a) => 1 + 0.09 * Math.cos(a * 10),
	);
	const period = 2.4;
	const inside: [number, number, "purse" | "shell"][] = [
		[-0.72, 0.42, "purse"],
		[0.42, 0.78, "shell"],
		[0.82, -0.22, "purse"],
		[-0.18, -0.72, "shell"],
		[0.02, 0.05, "purse"],
	];

	return {
		center: [0, 1.35, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			// At rest the lid leans on the back of the steamer.
			const open = mix(0, 1, progress);
			const lidAt = compose(
				place(-0.35 - open * 0.1, 1.5 + open * 0.5, -0.95),
				compose(
					turn("x", -0.98 - open * 0.14),
					turn("z", 0.1 + Math.sin(phase) * 0.05 * progress),
				),
			);
			const top = 0.66;
			return {
				parts: [
					at(tier, grey * 0.55, place(0, 0, 0)),
					at(hoop, grey * 1.7, place(0, 0.03, 0)),
					at(hoop, grey * 1.7, place(0, 0.45, 0)),
					at(tier, grey * 0.55, place(0, top, 0)),
					at(hoop, grey * 1.7, place(0, top + 0.03, 0)),
					at(hoop, grey * 1.7, place(0, top + 0.45, 0)),
					at(lid, grey * 0.7, lidAt),
					...[-0.9, -0.45, 0, 0.45, 0.9].map((z) =>
						at(
							strip,
							black,
							lidAt,
							place(0, 0.56 - Math.abs(z) * 0.14, z),
							stretch(Math.sqrt(1 - (z / 1.75) ** 2) * 0.72, 1, 1),
						),
					),
					at(knob, grey * 1.6, lidAt, place(0, 0.58, 0)),
					...inside.flatMap(([x, z, kind], i) => {
						const hop =
							Math.max(0, Math.sin(phase * 2 + i * 1.3)) * 0.12 * progress;
						const base = place(x, top + 0.2 + hop, z);
						return kind === "purse"
							? [
									at(purse, grey * 0.35, base),
									at(
										roe,
										black,
										base,
										place(0, 0.52, 0),
										stretch(0.17, 0.12, 0.17),
									),
								]
							: [at(shell, white, base, turn("y", i))];
					}),
				],
				puffs: steam(clock, [0, 1.7, 0.1], 0.2 + 0.5 * progress),
			};
		},
	};
}

/** Teochew: gongfu tea. The pot goes round over three small cups. */
export function gongfu(): Scene {
	const tray = lathe(
		[
			[0, 0],
			[1.85, 0],
			[2, 0.12],
			[2, 0.46],
			[1.88, 0.52],
			[1.8, 0.46],
			[0, 0.46],
		],
		40,
	);
	const slot = box(1, 0.02, 0.09);
	const pot = lathe(
		[
			[0, 0],
			[0.5, 0],
			[0.86, 0.26],
			[0.94, 0.56],
			[0.78, 0.86],
			[0.48, 1],
			[0, 1],
		],
		32,
	);
	const cover = lathe(
		[
			[0.52, 0],
			[0.5, 0.07],
			[0.3, 0.17],
			[0.08, 0.2],
			[0.08, 0.26],
			[0.15, 0.32],
			[0.12, 0.42],
			[0, 0.45],
		],
		24,
	);
	const spout = bar(0.24, 0.1, 0.82, 14);
	const handle = prism(circle(0, 0, 0.44, 24), 0.15, [circle(0, 0, 0.28, 24)]);
	const cup = lathe(
		[
			[0, 0],
			[0.24, 0],
			[0.28, 0.07],
			[0.46, 0.4],
			[0.41, 0.4],
			[0.24, 0.1],
			[0, 0.1],
		],
		24,
	);
	const tea = lathe(
		[
			[0.36, 0.28],
			[0, 0.29],
		],
		20,
	);
	const stream = bar(0.045, 0.06, 1, 8);
	const period = 3;
	const cups: [number, number][] = [
		[-1.02, 0.72],
		[-0.05, 1.24],
		[0.95, 0.86],
	];

	return {
		center: [0, 1.1, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			const tilt = smooth(progress);
			// Over the cups in a circle, so that each gets the same tea.
			const x = mix(0.35, 0.85 + Math.cos(phase) * 0.7, tilt);
			const z = mix(-0.55, -0.02 + Math.cos(phase + 2.4) * 0.16, tilt);
			const y = 0.47 + tilt * 0.95;
			const potAt = compose(
				place(x, y, z),
				compose(turn("y", mix(0.35, 0.7, tilt)), turn("z", tilt * 0.55)),
			);
			const mouth: Vec = [-1.32, 0.98, 0];
			const lip = compose(potAt, place(...mouth))[3];
			return {
				parts: [
					at(tray, grey * 0.8, place(0, 0, 0)),
					...[-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].map((row) =>
						at(
							slot,
							black,
							place(0, 0.465, row),
							stretch(Math.sqrt(1.7 ** 2 - row ** 2) * 1.86, 1, 1),
						),
					),
					at(pot, black * 0.62, potAt),
					at(cover, black * 0.62, potAt, place(0, 0.98, 0)),
					at(
						spout,
						black * 0.62,
						potAt,
						place(-0.72, 0.42, 0),
						turn("z", 0.82),
					),
					at(handle, black * 0.62, potAt, place(1.05, 0.55, 0)),
					...cups.flatMap(([cx, cz]) => [
						at(cup, white, place(cx, 0.47, cz)),
						at(tea, black, place(cx, 0.47, cz)),
					]),
					...(tilt > 0.75
						? [
								at(
									stream,
									grey * 1.5,
									place(lip[0], 0.62, lip[2]),
									stretch(1, Math.max(0.05, lip[1] - 0.62), 1),
								),
							]
						: []),
				],
				puffs: steam(clock, [-0.1, 1.05, 1], 0.12 + 0.3 * progress, 4),
			};
		},
	};
}

/** Points through which a closed line goes smoothly. */
function closed(points: [number, number][], steps = 6): [number, number][] {
	return points.flatMap((b, i) => {
		const a = points[(i - 1 + points.length) % points.length];
		const c = points[(i + 1) % points.length];
		const d = points[(i + 2) % points.length];
		return Array.from({ length: steps }, (_, j) => {
			const t = j / steps;
			return [0, 1].map(
				(k) =>
					b[k] +
					(t / 2) *
						(c[k] -
							a[k] +
							t *
								(2 * a[k] -
									5 * b[k] +
									4 * c[k] -
									d[k] +
									t * (3 * (b[k] - c[k]) + d[k] - a[k]))),
			) as [number, number];
		});
	});
}

/** Japanese: a taiyaki, hot from the iron, that swims. */
export function taiyaki(): Scene {
	const outline = closed([
		[-1.95, 0.05],
		[-1.7, 0.62],
		[-1.05, 0.98],
		[-0.2, 1.02],
		[0.6, 0.72],
		[1.05, 0.38],
		[1.55, 0.82],
		[2.02, 0.92],
		[1.86, 0.3],
		[1.72, -0.05],
		[1.92, -0.42],
		[1.98, -0.92],
		[1.5, -0.78],
		[1.02, -0.36],
		[0.55, -0.72],
		[-0.25, -0.98],
		[-1.1, -0.92],
		[-1.72, -0.55],
	]);
	const grown = (by: number) =>
		outline.map(([x, y]): [number, number] => [x * by, y * by]);
	const seam = prism(grown(1.06), 0.14);
	const half = prism(outline, 0.62);
	const cheek = prism(grown(0.9), 0.78);
	const line = (from: [number, number], to: [number, number], wide = 0.07) => {
		const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
		const length = Math.hypot(dx, dy);
		const [nx, ny] = [(-dy / length) * wide, (dx / length) * wide];
		return prism(
			[
				[from[0] - nx, from[1] - ny],
				[to[0] - nx, to[1] - ny],
				[to[0] + nx, to[1] + ny],
				[from[0] + nx, from[1] + ny],
			],
			0.05,
		);
	};
	const arc = (x: number, y: number, r: number, a: number, b: number) =>
		Array.from({ length: 6 }, (_, i) => {
			const [p, q] = [a + ((b - a) * i) / 6, a + ((b - a) * (i + 1)) / 6];
			return line(
				[x + Math.cos(p) * r, y + Math.sin(p) * r],
				[x + Math.cos(q) * r, y + Math.sin(q) * r],
				0.032,
			);
		});
	const scales = [
		[-0.55, 0.42],
		[-0.55, 0],
		[-0.55, -0.42],
		[-0.1, 0.62],
		[-0.1, 0.21],
		[-0.1, -0.21],
		[-0.1, -0.6],
		[0.34, 0.4],
		[0.34, 0],
		[0.34, -0.4],
	].flatMap(([x, y]) => arc(x, y, 0.23, -Math.PI / 2, Math.PI / 2));
	const gill = arc(-1.42, 0, 0.66, -0.95, 0.95);
	const rays = [
		line([1.35, 0.42], [1.78, 0.7], 0.03),
		line([1.34, 0.08], [1.7, 0.12], 0.03),
		line([1.32, -0.3], [1.72, -0.66], 0.03),
	];
	const smile = arc(-1.78, -0.2, 0.26, -1.1, 0.5);
	const eye = prism(circle(-1.36, 0.36, 0.15, 18), 0.06, [
		circle(-1.36, 0.36, 0.075, 14),
	]);
	const pupil = prism(circle(-1.36, 0.36, 0.07, 14), 0.06);
	const period = 1.8;

	return {
		center: [0, 1.2, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			const swim = Math.sin(phase * 2) * progress;
			const base = compose(
				place(0, 1.2 + Math.abs(Math.sin(phase)) * 0.24 * progress, 0),
				compose(turn("y", 0.46 + swim * 0.24), turn("z", -0.1 + swim * 0.07)),
			);
			const front = (mesh: Mesh, tone: number, z = 0.4): Part[] =>
				[1, -1].map((side) => at(mesh, tone, base, place(0, 0, z * side)));
			return {
				parts: [
					at(seam, grey * 1.7, base),
					at(half, grey * 1.05, base),
					at(cheek, grey * 0.8, base),
					...[...scales, ...gill, ...smile].flatMap((mesh) =>
						front(mesh, solid),
					),
					...rays.flatMap((mesh) => front(mesh, solid, 0.32)),
					...front(eye, solid, 0.41),
					...front(pupil, white, 0.41),
				],
				puffs: steam(clock, [-0.4, 2.2, 0], 0.1 + 0.45 * progress, 4),
			};
		},
	};
}

/** Korean: bibimbap in a hot stone bowl. The spoon mixes it. */
export function bibimbap(): Scene {
	const bowl = lathe(
		[
			[0, 0],
			[0.95, 0],
			[1.5, 0.32],
			[1.86, 0.86],
			[1.92, 1.16],
			[1.74, 1.16],
			[1.66, 0.92],
			[0, 0.92],
		],
		40,
	);
	const board = prism(roundedRectangle(2.35, 2.05, 0.4), 0.24);
	const egg = lathe(
		[
			[0, 0],
			[0.72, 0],
			[0.76, 0.07],
			[0.6, 0.13],
			[0, 0.13],
		],
		30,
		(a) => 1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.cos(a * 5),
	);
	const yolk = globe(18, 9);
	const strip = box(0.74, 0.12, 0.13);
	const rice = lathe(
		[
			[1.7, 0],
			[0, 0.12],
		],
		32,
	);
	const spoonBowl = globe(16, 8);
	const handle = box(2.5, 0.07, 0.16);
	const ear = box(0.34, 0.2, 0.62);
	const period = 2.6;
	/** A sixth of the bowl for each: carrots, greens, sprouts, beef, radish, mushrooms. */
	const tones = [grey * 1.3, solid, white, black, white, grey * 1.9];
	const sixth = lap / tones.length;
	const heap = prism(
		[
			[0.5, 0],
			...[0, 0.25, 0.5, 0.75, 1].map((t): [number, number] => {
				const a = 0.05 + t * (sixth - 0.1);
				return [Math.cos(a) * 1.62, Math.sin(a) * 1.62];
			}),
		],
		0.22,
	);
	const pieces = tones.flatMap((tone, i) =>
		// Steady, but not in rows.
		[0, 1, 2, 3].map((j) => ({
			tone,
			angle: (i + 0.24 + ((j * 0.37) % 0.56)) * sixth,
			radius: 0.92 + ((j * 0.29) % 0.56),
			twist: j * 0.8 - 0.7,
		})),
	);

	return {
		center: [0, 0.85, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			const stir = smooth(progress);
			return {
				parts: [
					at(board, grey * 1.1, place(0, 0.12, 0), turn("x", Math.PI / 2)),
					at(bowl, black, place(0, 0.24, 0)),
					...[1, -1].map((side) =>
						at(ear, black, turn("y", 0.35), place(side * 1.98, 1.18, 0)),
					),
					at(rice, white, place(0, 1.1, 0)),
					...tones.map((tone, i) =>
						at(
							heap,
							tone,
							place(0, 1.2, 0),
							turn("y", -i * sixth),
							turn("x", Math.PI / 2),
						),
					),
					...pieces.map(({ tone, angle, radius, twist }, i) =>
						at(
							strip,
							tone,
							place(
								0,
								1.34 + Math.max(0, Math.sin(phase * 2 + i)) * 0.09 * stir,
								0,
							),
							turn("y", -angle),
							place(radius, 0, 0),
							turn("y", twist),
						),
					),
					at(egg, white, place(0, 1.4, 0.05)),
					at(
						yolk,
						grey * 1.35,
						place(Math.sin(phase * 2) * 0.05 * stir, 1.55, 0.05),
						stretch(0.31, 0.2, 0.31),
					),
					// The spoon rests on the board and comes into the bowl.
					at(
						spoonBowl,
						grey * 0.5,
						place(
							mix(1.95, 1.05 + Math.cos(phase) * 0.3, stir),
							mix(0.42, 1.62, stir),
							mix(1.62, 0.75 + Math.sin(phase) * 0.3, stir),
						),
						turn("y", mix(0.15, -0.5, stir)),
						turn("z", mix(0, 0.62, stir)),
						stretch(0.36, 0.09, 0.27),
					),
					at(
						handle,
						grey * 0.5,
						place(
							mix(1.95, 1.05 + Math.cos(phase) * 0.3, stir),
							mix(0.42, 1.62, stir),
							mix(1.62, 0.75 + Math.sin(phase) * 0.3, stir),
						),
						turn("y", mix(0.15, -0.5, stir)),
						turn("z", mix(0, 0.62, stir)),
						place(mix(-1.55, 1.55, stir), 0.02, 0),
					),
				],
				puffs: steam(clock, [0, 1.75, 0], 0.2 + 0.45 * progress, 6),
			};
		},
	};
}

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** A solid from its corners, with flat sides that face away from the middle. */
function hull(corners: Vec[], sides: number[][]): Mesh {
	const middle = [0, 1, 2].map(
		(k) => corners.reduce((sum, corner) => sum + corner[k], 0) / corners.length,
	) as Vec;
	return sides.map((side) => {
		const loop = side.map((i) => corners[i]);
		const [a, b] = [minus(loop[1], loop[0]), minus(loop[2], loop[0])];
		let normal: Vec = [
			a[1] * b[2] - a[2] * b[1],
			a[2] * b[0] - a[0] * b[2],
			a[0] * b[1] - a[1] * b[0],
		];
		const out = minus(loop[0], middle);
		const sign =
			normal[0] * out[0] + normal[1] * out[1] + normal[2] * out[2] > 0 ? 1 : -1;
		const length = Math.hypot(...normal) * sign;
		normal = [normal[0] / length, normal[1] / length, normal[2] / length];
		return { normal, loops: [sign > 0 ? loop : [...loop].reverse()] };
	});
}

/** Hokkien: a bunch of zongzi with pork, which hangs from its strings. */
export function zongzi(): Scene {
	// Four corners, each cut off a little.
	const tips: Vec[] = [
		[-0.92, 0.42, 0.42],
		[0.92, 0.42, 0.42],
		[0, 0.5, -0.92],
		[0, -0.98, 0.05],
	];
	const cut = 0.14;
	const corners = tips.flatMap((tip, i) =>
		tips
			.filter((_, j) => j !== i)
			.map(
				(other) =>
					[0, 1, 2].map((k) => tip[k] + (other[k] - tip[k]) * cut) as Vec,
			),
	);
	/** The corner cut off at `i`, on the way to `j`. */
	const near = (i: number, j: number) => i * 3 + (j > i ? j - 1 : j);
	const body = hull(corners, [
		...[0, 1, 2, 3].map((i) => [0, 1, 2].map((k) => i * 3 + k)),
		...[
			[0, 1, 2],
			[0, 1, 3],
			[1, 2, 3],
			[0, 2, 3],
		].map(([a, b, c]) => [
			near(a, b),
			near(b, a),
			near(b, c),
			near(c, b),
			near(c, a),
			near(a, c),
		]),
	]);
	const between = (a: Vec, b: Vec, t: number) =>
		[0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as Vec;
	/** A cord or a vein from one place to another, a little above the leaf. */
	const line = (from: Vec, to: Vec, wide: number): [Mesh, Matrix] => {
		const d = minus(to, from);
		const length = Math.hypot(...d);
		const yaw = Math.atan2(-d[2], d[0]);
		const rise = Math.asin(d[1] / length);
		return [
			box(length, wide, wide),
			compose(
				place(...between(from, to, 0.5)),
				compose(turn("y", yaw), turn("z", rise)),
			),
		];
	};
	const lift = (p: Vec): Vec => [p[0] * 1.03, p[1] * 1.03, p[2] * 1.03];
	const [left, right, back, foot] = tips;
	// The string goes around twice.
	const cords = [0.36, 0.52].flatMap((t) => {
		const ring = [left, right, back].map((tip) =>
			lift(between(foot, tip, t + 0.1)),
		);
		return ring.map((from, i) => line(from, ring[(i + 1) % 3], 0.075));
	});
	// Veins of the leaf, from the foot to the upper edge.
	const veins = [0.25, 0.5, 0.75].flatMap((t) => [
		line(
			lift(between(foot, between(left, right, t), 0.16)),
			lift(between(left, right, t)),
			0.022,
		),
		line(
			lift(between(foot, between(right, back, t), 0.16)),
			lift(between(right, back, t)),
			0.022,
		),
		line(
			lift(between(foot, between(left, back, t), 0.16)),
			lift(between(left, back, t)),
			0.022,
		),
	]);
	const knot = globe(12, 7);
	const loop = prism(circle(0, 0, 0.26, 20), 0.07, [circle(0, 0, 0.18, 20)]);
	const top: Vec = [0, 3.5, 0];
	const large = stretch(1.32, 1.32, 1.32);
	const hung = [
		{ x: -1.18, z: -0.1, drop: 1.45, twist: 0.7, tone: grey * 0.7 },
		{ x: 1.18, z: -0.1, drop: 1.25, twist: 0.2, tone: grey * 0.5 },
		{ x: 0, z: 0.35, drop: 2.2, twist: 0.46, tone: grey * 0.6 },
	];
	const period = 2.4;

	return {
		center: [0, 2, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			return {
				parts: [
					at(knot, black, place(...top), stretch(0.17, 0.2, 0.17)),
					at(loop, black, place(top[0], top[1] + 0.36, top[2])),
					...hung.flatMap(({ x, z, drop, twist, tone }, i) => {
						const swing = Math.sin(phase + i * 0.9) * 0.13 * progress;
						const base = compose(
							place(...top),
							compose(
								compose(facing, turn("z", swing)),
								compose(
									place(x, -drop, z),
									compose(
										turn(
											"y",
											twist - 0.55 + Math.sin(phase + i) * 0.25 * progress,
										),
										large,
									),
								),
							),
						);
						const from: Vec = [0, 0.4, 0];
						const start = compose(base, place(...from))[3];
						const [cord, cordAt] = line(start, top, 0.055);
						return [
							at(body, tone, base),
							...cords.map(([mesh, matrix]) => at(mesh, solid, base, matrix)),
							...veins.map(([mesh, matrix]) =>
								at(mesh, grey * 1.8, base, matrix),
							),
							at(cord, black, cordAt),
						];
					}),
				],
				puffs: steam(clock, [0, 3, 0.4], 0.3 * progress, 4),
			};
		},
	};
}
