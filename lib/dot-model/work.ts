import {
	bar,
	box,
	circle,
	compose,
	type Part,
	place,
	prism,
	turn,
	type Vec,
} from "./render";
import {
	black,
	clamp,
	grey,
	paper,
	roundedRectangle,
	type Scene,
	smooth,
	solid,
	white,
} from "./scene";

const lap = Math.PI * 2;
const lay = turn("x", -Math.PI / 2);

/** A laptop that writes a few lines of code. */
export function laptop(): Scene {
	const base = prism(roundedRectangle(1.8, 1.2, 0.14), 0.16);
	const lid = prism(roundedRectangle(1.8, 1.24, 0.14), 0.12);
	const glass = box(3.3, 2.16, 0.03);
	const cap = box(0.24, 0.07, 0.2);
	const space = box(1.3, 0.07, 0.2);
	const pad = box(1.0, 0.03, 0.55);
	// Indent and length of each piece of a line.
	const code: [number, number][][] = [
		[
			[0, 0.6],
			[0.72, 1.0],
		],
		[[0.3, 0.9]],
		[
			[0.3, 0.4],
			[0.82, 1.1],
		],
		[[0.6, 1.4]],
		[[0.3, 0.5]],
		[[0, 0.25]],
	];
	const total = code.flat().reduce((sum, [, size]) => sum + size, 0);
	const beat = 3.4;

	return {
		span: 5.5,
		center: [0, 1.28, -0.35],
		period: beat,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			// At rest the page is full. On a visit it is typed again.
			const typed = progress > 0 && t > 0 ? clamp(t / 0.82) * total : total;
			const lift = compose(
				turn("y", 0.3),
				compose(
					place(0, 0.14, -1.1),
					compose(turn("x", -0.3), place(0, 1.24, 0)),
				),
			);
			const parts: Part[] = [
				{
					mesh: base,
					tone: white,
					matrix: compose(turn("y", 0.3), compose(place(0, 0.08, 0.1), lay)),
				},
				{
					mesh: pad,
					tone: grey,
					matrix: compose(turn("y", 0.3), place(0, 0.17, 0.92)),
				},
				{ mesh: lid, tone: white, matrix: lift },
				{ mesh: glass, tone: solid, matrix: compose(lift, place(0, 0, 0.06)) },
			];
			let left = typed;
			let caret: [number, number] = [0, 0];
			code.forEach((line, row) => {
				for (const [x, size] of line) {
					const shown = Math.min(size, Math.max(0, left));
					left -= size;
					if (shown < 0.05) continue;
					caret = [x + shown + 0.1, row];
					parts.push({
						mesh: box(shown, 0.13, 0.03),
						tone: paper,
						matrix: compose(
							lift,
							place(-1.4 + x + shown / 2, 0.8 - row * 0.31, 0.09),
						),
					});
				}
			});
			parts.push({
				mesh: box(0.1, 0.22, 0.03),
				tone: paper,
				matrix: compose(
					lift,
					place(-1.4 + caret[0], 0.8 - caret[1] * 0.31, 0.09),
				),
			});
			const busy = Math.floor(clock * 14);
			for (let row = 0; row < 4; row++) {
				for (let i = 0; i < 11; i++) {
					if (row === 3 && i > 3 && i < 7) continue;
					const down =
						progress > 0.5 && t < 0.82 && (busy * 7) % 33 === row * 11 + i;
					parts.push({
						mesh: cap,
						tone: down ? solid : grey,
						matrix: compose(
							turn("y", 0.3),
							place((i - 5) * 0.29, down ? 0.16 : 0.2, -0.72 + row * 0.27),
						),
					});
				}
			}
			parts.push({
				mesh: space,
				tone: grey,
				matrix: compose(turn("y", 0.3), place(0, 0.2, 0.36)),
			});
			return { parts };
		},
	};
}

/** A graphics card with two fans. */
export function gpu(): Scene {
	const wide = 2.15;
	const board = box(wide * 2, 1.9, 0.1);
	const shroud = prism(roundedRectangle(wide, 0.92, 0.12), 0.5, [
		circle(-1.03, 0, 0.78, 32),
		circle(1.03, 0, 0.78, 32),
	]);
	const well = box(wide * 2 - 0.1, 1.7, 0.06);
	const hub = prism(circle(0, 0, 0.24, 18), 0.2);
	const blade = prism(
		[
			[0.2, -0.1],
			[0.48, -0.2],
			[0.73, -0.12],
			[0.7, 0.14],
			[0.44, 0.1],
			[0.2, 0.08],
		],
		0.05,
	);
	const contacts = box(1.7, 0.2, 0.08);
	const tooth = box(0.07, 0.14, 0.1);
	const bracket = box(0.08, 2.4, 0.7);
	const spin = 0.9;

	return {
		span: 5.3,
		center: [0, 1.2, 0],
		period: 0,
		frame(_, clock) {
			const card = compose(
				turn("y", 0.42),
				compose(place(0, 1.24, 0), turn("x", -0.16)),
			);
			const on = (
				mesh: Part["mesh"],
				tone: number,
				at: Part["matrix"],
			): Part => ({
				mesh,
				tone,
				matrix: at ? compose(card, at) : card,
			});
			return {
				parts: [
					on(board, black, place(0, -0.04, -0.3)),
					on(well, solid, place(0, 0, -0.2)),
					on(shroud, white, place(0, 0, 0.06)),
					on(bracket, grey, place(-wide - 0.06, -0.06, -0.02)),
					on(contacts, black, place(-0.7, -1.06, -0.3)),
					...Array.from({ length: 11 }, (_, i) =>
						on(tooth, white, place(-1.45 + i * 0.15, -1.08, -0.27)),
					),
					...[-1.03, 1.03].flatMap((x, fan) => {
						const angle = (clock / spin) * lap * (fan ? -1 : 1);
						return [
							on(hub, white, place(x, 0, 0.1)),
							...Array.from({ length: 7 }, (_, i) =>
								on(
									blade,
									grey * 0.8,
									compose(
										place(x, 0, 0.06),
										compose(turn("z", angle + (i / 7) * lap), turn("x", 0.35)),
									),
								),
							),
						];
					}),
				],
			};
		},
	};
}

/** A container ship that rolls on a small swell. */
export function ship(): Scene {
	const deck = (grow: number): [number, number][] => [
		[-2.05 * grow, -0.62 * grow],
		[1.2, -0.62 * grow],
		[2.3 * grow, 0],
		[1.2, 0.62 * grow],
		[-2.05 * grow, 0.62 * grow],
	];
	const hull = prism(deck(1), 0.62);
	const keel = prism(deck(0.96), 0.3);
	const crate = box(0.72, 0.36, 0.36);
	const rib = box(0.03, 0.3, 0.02);
	const house = box(0.42, 1.25, 1.0);
	const glass = box(0.03, 0.14, 0.8);
	const wing = box(0.5, 0.1, 1.3);
	const funnel = bar(0.14, 0.14, 0.45, 14);
	const tones = [
		white,
		black,
		grey * 1.6,
		black,
		grey,
		white,
		grey * 1.6,
		white,
		black,
	];
	const beat = 3;

	return {
		span: 5.4,
		center: [0, 1.05, 0],
		period: beat,
		frame(progress, clock) {
			const phase = (clock / beat) * lap;
			const roll = Math.sin(phase) * progress;
			const boat = compose(
				turn("y", 0.12),
				compose(
					place(0, 0.18 + Math.sin(phase * 2) * 0.05 * progress, 0),
					compose(turn("z", roll * 0.06), turn("x", roll * 0.05)),
				),
			);
			const on = (
				mesh: Part["mesh"],
				tone: number,
				at: Part["matrix"],
			): Part => ({
				mesh,
				tone,
				matrix: at ? compose(boat, at) : boat,
			});
			const crates: Part[] = [];
			for (let x = 0; x < 3; x++) {
				for (let z = 0; z < 3; z++) {
					const tall = [3, 3, 2][x] - (z === 2 && x === 0 ? 1 : 0);
					for (let y = 0; y < tall; y++) {
						const at: Vec = [-0.72 + x * 0.78, 0.98 + y * 0.38, (z - 1) * 0.39];
						crates.push(
							on(crate, tones[(x * 4 + y * 2 + z * 5) % 9], place(...at)),
						);
						if (z === 2) {
							crates.push(
								...[-0.24, 0, 0.24].map((dx) =>
									on(rib, grey, place(at[0] + dx, at[1], at[2] + 0.18)),
								),
							);
						}
					}
				}
			}
			const wave = (z: number, shift: number): Vec[] =>
				Array.from({ length: 150 }, (_, i): Vec => {
					const x = -2.2 + (i / 149) * 4.2;
					return [x, Math.abs(Math.sin(x * 2.4 + shift + phase / 2)) * 0.14, z];
				});
			return {
				parts: [
					on(keel, solid, compose(place(0, 0.12, 0), lay)),
					on(hull, white, compose(place(0, 0.5, 0), lay)),
					...crates,
					on(house, white, place(-1.62, 1.4, 0)),
					on(glass, solid, place(-1.4, 1.78, 0)),
					on(wing, white, place(-1.62, 2.06, 0)),
					on(funnel, black, place(-1.72, 2.1, 0)),
				],
				strokes: [wave(0.98, 0), wave(1.4, 1.2)],
				puffs: [0, 1, 2].map((i) => {
					const age = ((clock / beat) * 2 + i / 3) % 1;
					return {
						at: [-1.8 - age * 0.7, 2.75 + age * 0.75, 0] as Vec,
						radius: 0.12 + age * 0.22,
						opacity: 0.75 * (1 - age) * Math.min(1, age * 5) * progress,
					};
				}),
			};
		},
	};
}

/** A browser window in which a pen draws a curve between two handles. */
export function page(): Scene {
	const sheet = prism(roundedRectangle(2.05, 1.5, 0.16), 0.16);
	const strip = box(4.1, 0.4, 0.03);
	const light = prism(circle(0, 0, 0.09, 12), 0.03);
	const field = prism(roundedRectangle(1.05, 0.1, 0.09), 0.03);
	const knot = box(0.2, 0.2, 0.05);
	const grip = prism(circle(0, 0, 0.09, 12), 0.05);
	const nib = prism(
		[
			[0, 0],
			[0.3, 0.42],
			[0.24, 0.92],
			[-0.24, 0.92],
			[-0.3, 0.42],
		],
		0.12,
		[circle(0, 0.5, 0.075, 10)],
	);
	const slit = box(0.035, 0.42, 0.14);
	const holder = box(0.56, 0.34, 0.16);
	const foot = box(2.0, 0.14, 0.9);
	const beat = 2.6;
	const ends: [number, number][] = [
		[-1.45, -0.95],
		[-0.75, 1.05],
		[0.55, -1.35],
		[1.4, 0.55],
	];
	const at = (t: number): [number, number] => {
		const u = 1 - t;
		const f = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
		return [0, 1].map((axis) =>
			ends.reduce((sum, p, i) => sum + p[axis] * f[i], 0),
		) as [number, number];
	};

	return {
		span: 5.5,
		center: [0, 1.65, 0],
		period: beat,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			const drawn = progress > 0 && t > 0 ? smooth(clamp(t / 0.8)) : 1;
			const stand = compose(
				turn("y", 0.46),
				compose(place(0, 1.6, 0), turn("x", -0.14)),
			);
			const on = (
				mesh: Part["mesh"],
				tone: number,
				[x, y, z]: Vec,
				spin = place(0, 0, 0),
			): Part => ({
				mesh,
				tone,
				matrix: compose(stand, compose(place(x, y, z), spin)),
			});
			const line = (points: [number, number][], z = 0.12) =>
				points.map(([x, y]): Vec => compose(stand, place(x, y, z))[3]);
			const dashes = (a: [number, number], b: [number, number]) =>
				line(
					Array.from({ length: 60 }, (_, i): [number, number] => [
						a[0] + ((b[0] - a[0]) * i) / 59,
						a[1] + ((b[1] - a[1]) * i) / 59,
					]).filter((_, i) => i % 5 < 4),
				);
			const [px, py] = at(drawn);
			const pen = turn("z", -0.5);
			return {
				parts: [
					{
						mesh: foot,
						tone: grey,
						matrix: compose(turn("y", 0.46), place(0, 0.07, 0)),
					},
					on(sheet, 0.02, [0, 0, 0]),
					on(strip, black, [0, 1.26, 0.09]),
					...[0, 1, 2].map((i) =>
						on(light, white, [-1.8 + i * 0.27, 1.26, 0.12]),
					),
					on(field, white, [0.45, 1.26, 0.12]),
					on(knot, solid, [...ends[0], 0.12]),
					on(knot, solid, [...ends[3], 0.12]),
					on(grip, white, [...ends[1].map((v) => v * 0.8), 0.12] as Vec),
					on(grip, white, [...ends[2].map((v) => v * 0.8), 0.12] as Vec),
					on(nib, white, [px, py, 0.3], pen),
					on(slit, solid, [px + 0.1, py + 0.19, 0.31], pen),
					on(holder, solid, [px + 0.51, py + 0.93, 0.3], pen),
				],
				strokes: [
					...[0, 0.018, -0.018].map((dy) =>
						line(
							Array.from({ length: 260 }, (_, i) => at((i / 259) * drawn)).map(
								([x, y]): [number, number] => [x, y + dy],
							),
						),
					),
					dashes(ends[0], [ends[1][0] * 0.8, ends[1][1] * 0.8]),
					dashes(ends[3], [ends[2][0] * 0.8, ends[2][1] * 0.8]),
				],
			};
		},
	};
}
