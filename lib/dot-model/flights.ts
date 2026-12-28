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
import { black, grey, mix, type Scene, solid, white } from "./scene";

/*
 * Two things that stand for games on the way: one races close to the ground, and
 * one drifts over a land that can be walked everywhere. Both are drawn for this
 * site, and neither comes from the games.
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

const at = (mesh: Mesh, tone: number, ...steps: Matrix[]): Part => ({
	mesh,
	tone,
	matrix: steps.reduceRight((inner, outer) => compose(outer, inner)),
});

/** A little racer without wheels. It leans into its curves and spits fire. */
export function racer(): Scene {
	// Seen from above, the nose at the left.
	const deck = prism(
		[
			[-2.25, 0.16],
			[-1.4, 0.52],
			[-0.2, 0.62],
			[1.25, 0.82],
			[1.45, 0.5],
			[1.45, -0.5],
			[1.25, -0.82],
			[-0.2, -0.62],
			[-1.4, -0.52],
			[-2.25, -0.16],
		],
		0.34,
	);
	const stripe = prism(
		[
			[-2.1, 0.09],
			[-0.85, 0.14],
			[-0.85, -0.14],
			[-2.1, -0.09],
		],
		0.03,
	);
	const wing = prism(
		[
			[-0.35, 0],
			[0.95, 1.12],
			[1.35, 1.12],
			[1.05, 0],
		],
		0.12,
	);
	const fin = prism(
		[
			[0, 0],
			[0.95, 0],
			[1.15, 0.82],
			[0.72, 0.82],
		],
		0.1,
	);
	const glass = globe(20, 9);
	const engine = lathe(
		[
			[0, 0],
			[0.3, 0.02],
			[0.38, 0.4],
			[0.36, 0.9],
			[0.25, 0.9],
			[0.2, 0.6],
			[0, 0.6],
		],
		20,
	);
	const number = prism(circle(0, 0, 0.27, 20), 0.03);
	const one = box(0.08, 0.3, 0.05);
	const flat = turn("x", -Math.PI / 2);
	const period = 2.4;

	return {
		center: [0, 0.95, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			const lean = Math.sin(phase) * 0.3 * progress;
			const lift = 0.62 + Math.sin(phase * 2) * 0.08 * progress;
			const body = compose(
				compose(
					place(-Math.abs(Math.sin(phase)) * 0.2 * progress, lift, 0),
					turn("y", 0.42 + Math.sin(phase) * 0.14 * progress),
				),
				compose(turn("x", lean - 0.04), turn("z", -0.05 - 0.05 * progress)),
			);
			const fire = [-1, 1].flatMap((side) =>
				Array.from({ length: 5 }, (_, i): Puff => {
					const t = (clock * 2.2 + i / 5) % 1;
					const [x, y, z] = compose(
						body,
						place(1.75 + t * 1.15, 0.12, side * 0.52),
					)[3];
					return {
						at: [x, y, z],
						radius: 0.26 - t * 0.12,
						opacity: progress * 0.95 * (1 - t),
					};
				}),
			);
			return {
				parts: [
					at(deck, white, body, flat),
					at(stripe, solid, body, place(0, 0.18, 0), flat),
					...[-1, 1].flatMap((side) => [
						at(
							wing,
							black,
							body,
							place(0, -0.04, side * 0.6),
							stretch(1, 1, side),
							turn("x", Math.PI / 2),
						),
						at(
							fin,
							grey * 1.6,
							body,
							place(0.4, 0.14, side * 0.72),
							turn("x", side * 0.22),
						),
						at(
							engine,
							grey,
							body,
							place(0.95, 0.12, side * 0.52),
							turn("z", -Math.PI / 2),
						),
					]),
					at(
						glass,
						black,
						body,
						place(-0.42, 0.2, 0),
						stretch(0.66, 0.4, 0.38),
					),
					at(number, white, body, place(0.72, 0.19, 0), flat),
					at(one, solid, body, place(0.72, 0.21, 0), flat),
				],
				puffs: fire,
			};
		},
	};
}

/** A parasol that drifts over a small round land with a tree, a hut and a path. */
export function parasol(): Scene {
	const panels = 8;
	const canopy = (from: number, inner: number): Mesh => {
		// One panel, curved from the tip to the edge.
		const rows = 6;
		const point = (row: number, side: number): Vec => {
			const t = row / rows;
			const a = ((from + side) / panels) * lap;
			// The edge hangs in arcs between the ribs.
			const r = Math.sin(t * 1.36) * 1.62 - inner;
			const y = Math.cos(t * 1.36) * 1.15 - inner;
			return [Math.cos(a) * r, y, Math.sin(a) * r];
		};
		const faces: Mesh = [];
		for (let row = 0; row < rows; row++) {
			for (let half = 0; half < 2; half++) {
				const corners = [
					point(row, half / 2),
					point(row, (half + 1) / 2),
					point(row + 1, (half + 1) / 2),
					point(row + 1, half / 2),
				];
				const a = ((from + (half + 0.5) / 2) / panels) * lap;
				const t = ((row + 0.5) / rows) * 1.36;
				const out: Vec = [
					Math.cos(a) * Math.sin(t),
					Math.cos(t),
					Math.sin(a) * Math.sin(t),
				];
				faces.push({ normal: out, loops: [corners] });
				faces.push({
					normal: [-out[0], -out[1], -out[2]],
					loops: [[...corners].reverse()],
				});
			}
		}
		return faces;
	};
	const sails = Array.from({ length: panels }, (_, i) => canopy(i, 0));
	const pole = bar(0.05, 0.05, 2.3, 8);
	const tip = bar(0.07, 0.02, 0.3, 8);
	const hook = prism(circle(0, 0, 0.24, 20), 0.1, [circle(0, 0, 0.14, 20)]);
	const land = lathe(
		[
			[0, -0.7],
			[0.5, -0.62],
			[1.25, -0.25],
			[1.62, 0.06],
			[1.55, 0.2],
			[0.9, 0.36],
			[0, 0.44],
		],
		30,
		(a) => 1 + 0.05 * Math.sin(a * 3) + 0.03 * Math.cos(a * 7),
	);
	const grass = lathe(
		[
			[1.64, 0.05],
			[1.57, 0.22],
			[0.92, 0.38],
			[0, 0.46],
		],
		30,
		(a) => 1 + 0.05 * Math.sin(a * 3) + 0.03 * Math.cos(a * 7),
	);
	const trunk = bar(0.07, 0.05, 0.4, 8);
	const crown = globe(12, 7);
	const hut = box(0.42, 0.34, 0.42);
	const roof = lathe(
		[
			[0.42, 0],
			[0, 0.36],
		],
		4,
	);
	const door = box(0.12, 0.2, 0.03);
	const period = 3.2;

	return {
		center: [0, 2, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			const drift = Math.sin(phase) * progress;
			const sail = compose(
				place(
					0.1 + drift * 0.28,
					2.75 + Math.sin(phase * 2) * 0.14 * progress,
					0,
				),
				compose(
					turn("z", -0.24 - drift * 0.16),
					turn(
						"y",
						mix(0.2, 0.2 + (clock / period) * lap, progress > 0.02 ? 1 : 0),
					),
				),
			);
			return {
				parts: [
					...sails.map((mesh, i) => at(mesh, i % 2 ? black : white, sail)),
					at(tip, black, sail, place(0, 1.12, 0)),
					at(pole, grey * 1.5, sail, place(0, -1.15, 0)),
					at(hook, grey * 1.5, sail, place(0.19, -1.17, 0)),
					at(land, grey * 1.5, place(0, 0.62, 0)),
					at(grass, white, place(0, 0.62, 0)),
					at(trunk, black, place(-0.78, 0.9, 0.35)),
					at(
						crown,
						grey * 1.2,
						place(-0.78, 1.5, 0.35),
						stretch(0.36, 0.4, 0.36),
					),
					at(hut, white, place(0.72, 1.12, 0.45), turn("y", 0.4)),
					at(
						roof,
						black,
						place(0.72, 1.29, 0.45),
						turn("y", 0.4 + Math.PI / 4),
					),
					at(
						door,
						solid,
						place(0.72, 1.05, 0.45),
						turn("y", 0.4),
						place(0, 0, 0.21),
					),
				],
			};
		},
	};
}
