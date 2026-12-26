import {
	bar,
	box,
	circle,
	compose,
	type Matrix,
	type Mesh,
	type Part,
	place,
	prism,
	turn,
	type Vec,
} from "./render";
import { black, grey, mix, paper, type Scene, solid, white } from "./scene";

const lap = Math.PI * 2;
const flat = turn("x", -Math.PI / 2);
const facing = turn("y", 0.42);

/** Flat shapes on one plane, seen from the front only. */
const print = (...loops: [number, number][][]): Mesh =>
	loops.map((loop) => ({
		normal: [0, 0, 1],
		loops: [loop.map(([x, y]): Vec => [x, y, 0])],
	}));

const tile = (x: number, y: number, width: number, height: number) =>
	[
		[x, y],
		[x + width, y],
		[x + width, y + height],
		[x, y + height],
	] as [number, number][];

// GITADORA in letters of three by five.
const sign = [
	"111 1 111 111 110 111 111 111",
	"100 1 010 101 101 101 101 101",
	"101 1 010 111 101 101 110 111",
	"101 1 010 101 101 101 101 101",
	"111 1 010 101 110 111 101 101",
];

/** The cymbals are fans of rubber on a clear plate. */
const fan = [
	...Array.from({ length: 13 }, (_, i): [number, number] => {
		const angle = -Math.PI / 2 + (i / 12 - 0.5) * 2.1;
		return [Math.cos(angle) * 0.62, Math.sin(angle) * 0.62];
	}),
	[0.14, 0.02] as [number, number],
	[-0.14, 0.02] as [number, number],
];

/** DrumMania in the GITADORA arena model: three screens around seven pads. */
export function drums(): Scene {
	const desk = prism(
		[
			[-1.75, 0.7],
			[-1.75, -0.8],
			[-1.2, -1],
			[-0.8, -0.1],
			[0.8, -0.1],
			[1.2, -1],
			[1.75, -0.8],
			[1.75, 0.7],
		],
		1.3,
	);
	const woofer = prism(circle(0, 0, 0.44, 26), 0.08);
	const cone = prism(circle(0, 0, 0.3, 22), 0.03);
	const monitor = box(2.2, 1.42, 0.24);
	const display = print(tile(-1, -0.6, 2, 1.2));
	const track = print([
		[-0.26, 0.52],
		[-0.86, -0.54],
		[0.86, -0.54],
		[0.26, 0.52],
	]);
	const line = print(tile(-0.8, -0.44, 1.6, 0.07));
	const wing = box(0.86, 1.62, 0.3);
	const poster = print(tile(-0.36, -0.74, 0.72, 1.48));
	// One of the two singers on the side screens.
	const singer = print(
		circle(0, 0.26, 0.2, 14),
		[
			[-0.3, -0.74],
			[0.3, -0.74],
			[0.16, 0],
			[-0.16, 0],
		],
		[
			[-0.32, -0.1],
			[-0.24, -0.02],
			[0.3, -0.42],
			[0.2, -0.52],
		],
	);
	const cabin = box(0.62, 0.5, 0.5);
	const board = prism(
		[
			[-1.3, 0],
			[1.5, 0],
			[1.5, 0.2],
			[1.28, 0.24],
			[1.16, 0.72],
			[-1.04, 0.72],
		],
		0.2,
	);
	const beam = box(0.12, 0.9, 0.12);
	const name = print(
		...sign.flatMap((row, y) => {
			let at = 0;
			return row.split(" ").flatMap((letter) => {
				const start = at;
				at += letter.length + 1;
				return [...letter].flatMap((dot, x) =>
					dot === "1"
						? [tile((start + x) * 0.074 - 1.02, 0.5 - y * 0.082, 0.076, 0.084)]
						: [],
				);
			});
		}),
	);
	const rubber = bar(0.45, 0.45, 0.12, 24);
	const skin = bar(0.37, 0.37, 0.03, 24);
	const plate = prism(circle(0, 0, 0.5, 24), 0.02);
	const blade = prism(fan, 0.07);
	const nut = bar(0.09, 0.09, 0.06, 10);
	const pole = box(0.06, 1, 0.06);
	const panel = box(0.52, 0.7, 0.1);
	const glass = print(tile(-0.19, -0.26, 0.38, 0.52));
	const shoe = box(0.34, 0.07, 0.86);
	const pedal = box(0.24, 0.05, 0.74);

	const beat = 0.22;
	// h hi-hat, s snare, t high tom, l low tom, f floor tom, c and r cymbals,
	// k bass pedal, p left pedal.
	const chart = "kc h s h kh h sp h kr t l f".split(" ");
	const heads: [string, Vec, number][] = [
		["s", [-0.52, 1.52, 0.92], 0.3],
		["f", [0.56, 1.46, 0.92], 0.3],
		["t", [-0.46, 1.86, 0.3], 0.5],
		["l", [0.46, 1.86, 0.3], 0.5],
	];
	const cymbals: [string, Vec][] = [
		["c", [-1.22, 2.3, 0.35]],
		["h", [-1.5, 1.78, 0.85]],
		["r", [1.22, 2.3, 0.35]],
	];

	return {
		span: 7.1,
		center: [0, 2.42, 0],
		period: beat * chart.length,
		frame(progress, clock) {
			const now = clock / beat;
			const step = Math.floor(now);
			const push = Math.max(0, 1 - (now % 1) * 1.3) * progress;
			const down = (key: string) =>
				chart[step % chart.length].includes(key) ? push : 0;
			const parts: Part[] = [];
			const add = (mesh: Mesh, tone: number, matrix: Matrix) =>
				parts.push({ mesh, tone, matrix: compose(facing, matrix) });
			const thump = down("k");

			add(desk, white, compose(place(0, 0.65, 0), flat));
			add(woofer, solid, place(0, 0.72, 0.13));
			add(cone, mix(grey, paper, thump), place(0, 0.72, 0.18 + thump * 0.06));

			const screen = compose(place(0, 3.02, -0.5), turn("x", -0.06));
			add(monitor, white, screen);
			add(display, solid, compose(screen, place(0, 0, 0.13)));
			add(track, paper, compose(screen, place(0, 0, 0.16)));
			add(line, solid, compose(screen, place(0, 0, 0.18)));
			for (let ahead = 1; ahead < 5; ahead++) {
				// Notes come down the track and grow on the way.
				const near = 1 - (ahead - (now % 1)) / 4;
				const keys = chart[(step + ahead) % chart.length];
				for (const key of keys) {
					const lane = Math.floor("chsktlfr".indexOf(key) / 2.7) - 1;
					if (key === "p" || near < 0) continue;
					const size = mix(0.16, 0.56, near ** 1.6);
					add(
						print(tile(-size * 0.4, 0, size * 0.8, size * 0.26)),
						solid,
						compose(
							screen,
							place(lane * size, mix(0.46, -0.46, near ** 1.6), 0.19),
						),
					);
				}
			}
			for (const side of [-1, 1]) {
				const door = compose(
					place(side * 1.5, 3.02, -0.24),
					turn("y", side * -0.5),
				);
				add(wing, white, door);
				add(poster, grey, compose(door, place(0, 0, 0.16)));
				add(singer, solid, compose(door, place(0, 0, 0.17)));
				add(
					cabin,
					black,
					compose(
						place(side * 1.45, 4.12, -0.2),
						compose(turn("y", side * -0.45), turn("x", 0.18)),
					),
				);
				add(
					beam,
					grey,
					compose(place(side * 0.72, 4.06, -0.55), turn("z", side * -0.5)),
				);
			}
			const top = place(0, 4.42, -0.45);
			add(board, paper, top);
			add(name, solid, compose(top, place(0, 0.08, 0.11)));

			for (const [key, at, tilt] of heads) {
				const hit = down(key);
				const head = compose(
					place(at[0], at[1] - hit * 0.05, at[2]),
					turn("x", tilt),
				);
				add(rubber, solid, head);
				add(skin, mix(paper, black, hit), compose(head, place(0, 0.12, 0)));
			}
			for (const [key, at] of cymbals) {
				const hit = down(key);
				const swing = Math.sin((now % 1) * lap) * 0.28 * hit;
				const disc = compose(place(...at), turn("x", 0.34 + swing));
				add(pole, grey, place(at[0], at[1] - 0.52, at[2] - 0.05));
				add(plate, grey, compose(disc, flat));
				add(
					blade,
					mix(black, solid, 0.4),
					compose(disc, compose(place(0, 0.05, 0), flat)),
				);
				add(nut, paper, compose(disc, place(0, 0.08, 0)));
			}
			const touch = compose(
				place(1.52, 1.72, 0.72),
				compose(turn("y", -0.35), turn("x", -0.5)),
			);
			add(panel, white, touch);
			add(glass, solid, compose(touch, place(0, 0, 0.06)));
			for (const [key, x, twist] of [
				["p", -0.5, 0.3],
				["k", 0.3, 0],
			] as const) {
				const floor = compose(place(x, 0.05, 1.12), turn("y", twist));
				add(shoe, solid, floor);
				add(
					pedal,
					paper,
					compose(
						floor,
						compose(place(0, 0.17, 0), turn("x", 0.24 - down(key) * 0.18)),
					),
				);
			}
			return { parts };
		},
	};
}
