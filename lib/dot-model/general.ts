import {
	bar,
	box,
	compose,
	lathe,
	type Part,
	place,
	prism,
	turn,
} from "./render";
import {
	black,
	during,
	grey,
	mix,
	paper,
	roundedRectangle,
	type Scene,
	solid,
	white,
} from "./scene";

/*
 * What stands above a text in Trivia until a name in it is pointed at. None of
 * these belongs to one game, album or film.
 */

// An invader seven squares wide, with its feet out and in. One outline, because
// every edge between two parts prints a line.
const square = 0.17;
const invaders = [
	[1, 5],
	[2, 4],
].map((feet) => {
	const at = ([x, y]: number[]): [number, number] => [
		(x - 3.5) * square,
		(y - 2.5) * square,
	];
	const body = [
		[0, 1],
		...feet.flatMap((x) => [
			[x, 1],
			[x, 0],
			[x + 1, 0],
			[x + 1, 1],
		]),
		[7, 1],
		[7, 4],
		[6, 4],
		[6, 5],
		[5, 5],
		[5, 4],
		[2, 4],
		[2, 5],
		[1, 5],
		[1, 4],
		[0, 4],
	];
	const eyes = [2, 4].map((x) => [
		[x, 2],
		[x + 1, 2],
		[x + 1, 3],
		[x, 3],
	]);
	return prism(
		body.map(at),
		0.03,
		eyes.map((eye) => eye.map(at)),
	);
});

/** An upright arcade cabinet of no particular game. */
export function arcade(): Scene {
	// The side of the cabinet, seen from its right: front at the left.
	const side = prism(
		[
			[-0.72, 0],
			[-0.72, 1.12],
			[-1.12, 1.28],
			[-1.12, 1.5],
			[-0.46, 1.74],
			[-0.2, 3.12],
			[-0.76, 3.32],
			[-0.76, 3.92],
			[0.8, 3.92],
			[0.8, 0],
		],
		0.14,
	);
	const upright = turn("y", Math.PI / 2);
	const body = box(1.9, 1.2, 1.4);
	const back = box(1.9, 2.72, 0.7);
	const lid = box(1.9, 0.12, 1.5);
	const door = box(0.9, 0.7, 0.04);
	const slot = box(0.06, 0.24, 0.05);
	const panel = box(1.9, 0.18, 0.72);
	const glass = box(1.84, 1.34, 0.05);
	const sign = box(1.9, 0.56, 0.06);
	const word = box(1.2, 0.2, 0.08);
	const stick = bar(0.045, 0.045, 0.34, 10);
	const knob = lathe([
		[0, 0],
		[0.11, 0.04],
		[0.14, 0.13],
		[0.11, 0.22],
		[0, 0.26],
	]);
	const button = bar(0.1, 0.1, 0.07, 16);
	const ship = box(0.34, 0.12, 0.03);
	const shot = box(0.07, 0.2, 0.03);
	const table = compose(place(0, 1.5, 0.76), turn("x", 0.32));
	const screen = compose(place(0, 2.46, 0.36), turn("x", -0.2));
	const beat = 0.42;

	return {
		center: [0, 1.9, 0],
		period: beat * 8,
		frame(progress, clock) {
			const now = clock / beat;
			const walk = [0, 1, 2, 1, 0, -1, -2, -1][Math.floor(now) % 8];
			const tilt = Math.sin(now * Math.PI * 0.5) * 0.34 * progress;
			const fire = (now * 0.5) % 1;
			const parts: Part[] = [
				...[-1, 1].map((x) => ({
					mesh: side,
					tone: grey * 1.7,
					matrix: compose(place(x * 1.02, 0, 0), upright),
				})),
				{ mesh: body, tone: white, matrix: place(0, 0.6, 0) },
				{ mesh: back, tone: grey, matrix: place(0, 2.54, -0.42) },
				{ mesh: lid, tone: white, matrix: place(0, 3.85, 0) },
				{ mesh: door, tone: grey * 1.5, matrix: place(0, 0.56, 0.71) },
				...[-0.16, 0.16].map((x) => ({
					mesh: slot,
					tone: solid,
					matrix: place(x, 0.64, 0.73),
				})),
				{ mesh: panel, tone: white, matrix: table },
				{ mesh: glass, tone: solid, matrix: screen },
				{
					mesh: invaders[Math.floor(now) % 2],
					tone: paper,
					matrix: compose(screen, place(walk * 0.14, 0.14, 0.03)),
				},
				{
					mesh: ship,
					tone: paper,
					matrix: compose(screen, place(-tilt * 1.3, -0.54, 0.03)),
				},
				{ mesh: sign, tone: paper, matrix: place(0, 3.62, 0.74) },
				{ mesh: word, tone: solid, matrix: place(0, 3.62, 0.75) },
				...[0, 1, 2].map((n) => ({
					mesh: button,
					tone: n === 1 ? white : black,
					matrix: compose(
						table,
						place(
							0.1 + n * 0.28,
							0.08 -
								(n === 0 ? during(fire, 0, 0.1) - during(fire, 0.1, 0.3) : 0) *
									0.05 *
									progress,
							n % 2 ? -0.06 : 0.06,
						),
					),
				})),
			];
			const lever = compose(
				table,
				compose(place(-0.52, 0.08, 0.02), turn("z", tilt)),
			);
			parts.push(
				{ mesh: stick, tone: grey, matrix: lever },
				{
					mesh: knob,
					tone: solid,
					matrix: compose(lever, place(0, 0.3, 0)),
				},
			);
			if (progress > 0.5 && fire < 0.45)
				parts.push({
					mesh: shot,
					tone: paper,
					matrix: compose(
						screen,
						place(-tilt * 1.3, mix(-0.42, -0.24, fire / 0.45), 0.03),
					),
				});
			return { parts };
		},
	};
}

/** A small television with two aerials. It changes the channel while it plays. */
export function television(): Scene {
	const cabinet = prism(roundedRectangle(1.7, 1.2, 0.3), 1.5);
	const tube = prism(roundedRectangle(1.16, 0.92, 0.34), 0.08);
	const rim = prism(roundedRectangle(1.26, 1.02, 0.4), 0.05);
	const knob = prism(roundedRectangle(0.16, 0.16, 0.16), 0.14);
	const pointer = box(0.05, 0.24, 0.05);
	const slit = box(0.4, 0.05, 0.04);
	const foot = bar(0.05, 0.1, 0.42, 10);
	const socket = lathe([
		[0.34, 0],
		[0.28, 0.12],
		[0, 0.18],
	]);
	const rod = bar(0.035, 0.03, 1.15, 8);
	const tip = lathe([
		[0, 0],
		[0.08, 0.06],
		[0, 0.14],
	]);
	// What is on: a film, a song and a book.
	const film = prism(
		[
			[-0.36, -0.46],
			[0.5, 0],
			[-0.36, 0.46],
		],
		0.06,
	);
	const note = [
		{
			mesh: prism(roundedRectangle(0.17, 0.13, 0.13), 0.06),
			at: [-0.32, -0.36],
		},
		{
			mesh: prism(roundedRectangle(0.17, 0.13, 0.13), 0.06),
			at: [0.32, -0.26],
		},
		{ mesh: box(0.08, 0.78, 0.06), at: [-0.19, 0.02] },
		{ mesh: box(0.08, 0.78, 0.06), at: [0.45, 0.12] },
		{
			mesh: prism(
				[
					[-0.23, 0.3],
					[0.49, 0.4],
					[0.49, 0.58],
					[-0.23, 0.48],
				],
				0.06,
			),
			at: [0, 0],
		},
	];
	const book = [-1, 1].map((x) => ({
		mesh: prism(
			[
				[x * 0.04, -0.42],
				[x * 0.62, -0.3],
				[x * 0.62, 0.42],
				[x * 0.04, 0.3],
			].slice() as [number, number][],
			0.06,
		),
		at: [0, 0],
	}));
	const channels = [[{ mesh: film, at: [0, 0] }], note, book];
	const show = 0.85;
	const front = place(-0.36, 1.62, 0.76);

	return {
		center: [0, 1.9, 0],
		period: show * channels.length,
		frame(progress, clock) {
			const now = clock / show;
			const channel = Math.floor(now) % channels.length;
			// The picture is gone for a moment while the knob turns.
			const share = now % 1;
			const change = clock > 0 && share > 0.88;
			const dial = (Math.floor(now) + during(share, 0.8, 1)) * -1.05;
			const sway = Math.sin(now * Math.PI * 2) * 0.05 * progress;
			const parts: Part[] = [
				{ mesh: cabinet, tone: white, matrix: place(0, 1.62, 0) },
				{ mesh: rim, tone: grey * 1.4, matrix: front },
				{ mesh: tube, tone: solid, matrix: compose(front, place(0, 0, 0.02)) },
				...[0.42, -0.12].map((y, n) => {
					const at = compose(
						place(1.3, 1.62 + y, 0.8),
						turn("z", n ? 0.5 : dial),
					);
					return [
						{ mesh: knob, tone: grey * 1.4, matrix: at },
						{
							mesh: pointer,
							tone: solid,
							matrix: compose(at, place(0, 0, 0.08)),
						},
					];
				}),
				[0, 1, 2].map((n) => ({
					mesh: slit,
					tone: solid,
					matrix: place(1.3, 1.12 - n * 0.14, 0.76),
				})),
				[-1, 1].flatMap((x) =>
					[-1, 1].map((z) => ({
						mesh: foot,
						tone: black,
						matrix: place(x * 1.2, 0, z * 0.5),
					})),
				),
				{ mesh: socket, tone: black, matrix: place(0, 2.8, -0.1) },
				[-1, 1].flatMap((x) => {
					const aerial = compose(
						place(x * 0.1, 2.9, -0.1),
						turn("z", x * -0.62 + sway),
					);
					return [
						{ mesh: rod, tone: black, matrix: aerial },
						{
							mesh: tip,
							tone: solid,
							matrix: compose(aerial, place(0, 1.1, 0)),
						},
					];
				}),
			].flat();
			if (!change)
				parts.push(
					...channels[channel].map(({ mesh, at }) => ({
						mesh,
						tone: paper,
						matrix: compose(front, place(at[0], at[1], 0.08)),
					})),
				);
			return { parts };
		},
	};
}

/** A joystick with a ball on top and two buttons. */
export function joystick(): Scene {
	const flat = turn("x", -Math.PI / 2);
	const base = prism(roundedRectangle(1.6, 1.25, 0.28), 0.62);
	const plate = prism(roundedRectangle(1.42, 1.07, 0.2), 0.06);
	const collar = bar(0.46, 0.4, 0.07, 28);
	const boot = lathe([
		[0.36, 0],
		[0.3, 0.12],
		[0.16, 0.26],
		[0.1, 0.3],
	]);
	const shaft = bar(0.09, 0.09, 1.15, 14);
	const top = lathe([
		[0, 0],
		[0.24, 0.05],
		[0.4, 0.2],
		[0.46, 0.42],
		[0.4, 0.64],
		[0.24, 0.79],
		[0, 0.84],
	]);
	const ring = bar(0.29, 0.29, 0.05, 24);
	const button = bar(0.22, 0.22, 0.16, 24);
	const lap = 1.8;
	// Right, down, left, up, and a pause in the middle after each.
	const moves = [
		[1, 0],
		[0, 1],
		[-1, 0],
		[0, -1],
	];

	return {
		center: [0, 1.15, 0],
		period: lap,
		frame(progress, clock) {
			const t = ((clock / lap) % 1) * moves.length;
			const [x, z] = moves[Math.floor(t)];
			const share = t % 1;
			const lean =
				(during(share, 0, 0.3) - during(share, 0.5, 0.85)) * 0.42 * progress;
			const lever = compose(
				place(-0.55, 0.68, 0.05),
				compose(turn("z", -x * lean), turn("x", z * lean)),
			);
			const press = (n: number) =>
				n === Math.floor(t) % 2 ? (lean / 0.42) * 0.09 : 0;
			return {
				parts: [
					{
						mesh: base,
						tone: grey * 1.6,
						matrix: compose(place(0, 0.31, 0), flat),
					},
					{
						mesh: plate,
						tone: white,
						matrix: compose(place(0, 0.64, 0), flat),
					},
					{ mesh: collar, tone: black, matrix: place(-0.55, 0.66, 0.05) },
					{ mesh: boot, tone: solid, matrix: lever },
					{ mesh: shaft, tone: white, matrix: lever },
					{
						mesh: top,
						tone: black,
						matrix: compose(lever, place(0, 1.05, 0)),
					},
					...[0, 1].flatMap((n): Part[] => {
						const at = place(0.42 + n * 0.62, 0.66, n ? -0.22 : 0.34);
						return [
							{ mesh: ring, tone: grey * 1.6, matrix: at },
							{
								mesh: button,
								tone: n ? white : solid,
								matrix: compose(at, place(0, 0.04 - press(n), 0)),
							},
						];
					}),
				],
			};
		},
	};
}
