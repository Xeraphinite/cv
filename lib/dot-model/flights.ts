import { kirbyArm, kirbyAt } from "./kirby";
import {
	bar,
	box,
	circle,
	compose,
	lathe,
	type Matrix,
	type Mesh,
	type Part,
	type Puff,
	place,
	prism,
	stretch,
	turn,
	type Vec,
} from "./render";
import { black, grey, type Scene, solid, white } from "./scene";

/*
 * Kirby on two of his ways, for two games that would look alike with him alone:
 * he races close to the ground, and he walks a land under a parasol. The racer,
 * the parasol and the land are drawn for this site.
 */

const lap = Math.PI * 2;

const _globe = (steps: number, rows: number) =>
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

/** Kirby in a little racer without wheels, which leans into its curves. */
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
	// The rim of the seat.
	const seat = lathe(
		[
			[0.5, 0],
			[0.68, 0.02],
			[0.66, 0.16],
			[0.5, 0.18],
		],
		24,
	);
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
					turn("y", 0.98 + Math.sin(phase) * 0.14 * progress),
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
					at(seat, black, body, place(-0.3, 0.16, 0)),
					...kirbyAt(
						[
							place(-0.3, 0.86, 0),
							// He looks ahead, and a little to the reader.
							turn("y", -Math.PI / 2 + 0.66 - lean * 0.4),
							turn("x", -0.06),
							stretch(0.78, 0.78, 0.78),
						].reduce(compose, body),
						{
							left: kirbyArm([-0.92, 0.5 + 0.08 * progress, 0.12], 0.8),
							right: kirbyArm([0.9, -0.1, 0.42], 0.5),
						},
					),
					at(number, white, body, place(0.92, 0.19, 0), flat),
					at(one, solid, body, place(0.92, 0.21, 0), flat),
				],
				puffs: fire,
			};
		},
	};
}

/** Kirby with a parasol, out for a walk on a small round land. */
export function parasol(): Scene {
	const panels = 8;
	const canopy = (from: number): Mesh => {
		// One panel, curved from the tip to the edge.
		const rows = 6;
		const point = (row: number, side: number): Vec => {
			const t = row / rows;
			const a = ((from + side) / panels) * lap;
			// The edge hangs in arcs between the ribs.
			const r = Math.sin(t * 1.36) * 1.45;
			const y = Math.cos(t * 1.36) * 1.0;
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
	const sails = Array.from({ length: panels }, (_, i) => canopy(i));
	const pole = bar(0.05, 0.05, 2.3, 8);
	const tip = bar(0.07, 0.02, 0.3, 8);
	const coast = (a: number) =>
		1 + 0.05 * Math.sin(a * 3) + 0.03 * Math.cos(a * 7);
	const land = lathe(
		[
			[0, -0.34],
			[0.9, -0.3],
			[1.5, -0.12],
			[1.72, 0.06],
			[1.66, 0.16],
			[0, 0.24],
		],
		30,
		coast,
	);
	const grass = lathe(
		[
			[1.74, 0.05],
			[1.68, 0.18],
			[0, 0.26],
		],
		30,
		coast,
	);
	const period = 3.2;

	return {
		center: [0, 1.7, 0],
		period,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			const sway = Math.sin(phase) * progress;
			// He hops along, and the parasol follows.
			const hop = Math.abs(Math.sin(phase * 2)) * 0.2 * progress;
			const hero = [
				place(-0.12, 1.46 + hop, 0.1),
				turn("y", 0.42 + sway * 0.3),
				turn("z", sway * 0.08),
			].reduce(compose);
			const sail = [
				hero,
				place(1.02, 0.7, 0.05),
				turn("z", 0.3 - sway * 0.1),
				place(0, 0.72, 0),
			].reduce(compose);
			const canopyAt = compose(sail, turn("y", (clock / period) * lap));
			const ground = compose(place(0, 0.3, 0), stretch(0.86, 1, 0.86));
			return {
				parts: [
					...sails.map((mesh, i) => at(mesh, i % 2 ? black : white, canopyAt)),
					at(tip, black, sail, place(0, 1.0, 0)),
					at(pole, grey * 1.5, sail, place(0, -1.3, 0)),
					...kirbyAt(hero, {
						left: kirbyArm([-0.94, 0.1 + 0.3 * hop, 0.2], -0.5 - hop),
						right: kirbyArm([0.94, 0.5, 0.1], -0.85),
					}),
					at(land, grey * 1.5, ground),
					at(grass, white, ground),
				],
			};
		},
	};
}
