import {
	ball,
	bar,
	box,
	circle,
	compose,
	type Matrix,
	type Part,
	place,
	prism,
	stretch,
	turn,
	type Vec,
} from "./render";
import {
	black,
	clamp,
	during,
	grey,
	mix,
	paper,
	roundedRectangle,
	type Scene,
	smooth,
	white,
} from "./scene";

const flat = turn("x", -Math.PI / 2);
const lap = Math.PI * 2;
/** A control panel lies on a slope, like the front of an arcade cabinet. */
const slope = compose(turn("x", 0.2), place(0, 0.45, 0));

/**
 * Reads a pattern of beats. Each word is one beat and each character the key
 * to press on it. Returns how far down a key is, from 0 to 1.
 */
function pattern(chart: string, beat: number) {
	const steps = chart.split(" ");
	return {
		period: steps.length * beat,
		at(progress: number, clock: number) {
			const now = clock / beat;
			const keys = steps[Math.floor(now) % steps.length];
			const push = Math.max(0, 1 - (now % 1) * 1.4) * progress;
			return (key: number | string) => (keys.includes(String(key)) ? push : 0);
		},
	};
}

/** A key on the slope that sinks and darkens as it is pressed. */
const key = (
	mesh: Part["mesh"],
	tone: number,
	[x, y, z]: Vec,
	down: number,
	travel = 0.1,
): Part => ({
	mesh,
	tone: mix(tone, black, down),
	matrix: compose(slope, place(x, y - travel * down, z)),
});

/** beatmania IIDX on the 2P side: seven keys, then the turntable. */
export function decks(): Scene {
	const panel = prism(roundedRectangle(2.5, 1.1, 0.16), 0.5);
	const platter = bar(0.82, 0.82, 0.12, 32);
	const hub = bar(0.2, 0.2, 0.06, 16);
	const mark = box(0.1, 0.04, 0.5);
	const cap = box(0.38, 0.2, 0.7);
	const chart = pattern("1 3 5 7 24 6 1 35 2 46 7 135", 0.2);

	return {
		span: 6.1,
		center: [0, 0.5, 0],
		period: chart.period,
		frame(progress, clock) {
			const down = chart.at(progress, clock);
			// Two scratches back and forth for every pass of the pattern.
			const angle = Math.sin((clock / chart.period) * lap * 2) * 1.5;
			const table = compose(
				slope,
				compose(place(1.5, 0.25, 0), turn("y", angle)),
			);
			return {
				parts: [
					{ mesh: panel, tone: white, matrix: compose(slope, flat) },
					{ mesh: platter, tone: black, matrix: table },
					{ mesh: hub, tone: white, matrix: compose(table, place(0, 0.12, 0)) },
					{
						mesh: mark,
						tone: white,
						matrix: compose(table, place(0, 0.13, 0.52)),
					},
					...[1, 2, 3, 4, 5, 6, 7].map((n) =>
						key(
							cap,
							n % 2 ? white : grey * 2,
							[-2.1 + (n - 1) * 0.41, 0.35, n % 2 ? 0.45 : -0.42],
							down(n),
						),
					),
				],
			};
		},
	};
}

/** jubeat: sixteen panels that light up in a ripple. */
export function panels(): Scene {
	const body = prism(roundedRectangle(1.5, 1.5, 0.12), 0.6);
	const pad = prism(roundedRectangle(0.29, 0.29, 0.06), 0.16);
	const foot = box(2.2, 0.3, 1.4);
	const face = compose(place(0, 1.45, 0), turn("x", -0.7));
	const beat = 2.4;

	return {
		span: 5.2,
		center: [0, 1.25, 0],
		period: beat,
		frame(progress, clock) {
			const t = (clock / beat) % 1;
			return {
				parts: [
					{ mesh: foot, tone: grey, matrix: place(0, 0.15, -0.1) },
					{ mesh: body, tone: white, matrix: face },
					...Array.from({ length: 16 }, (_, i): Part => {
						const column = i % 4;
						const row = Math.floor(i / 4);
						// First a wave from one corner, then one from the middle.
						const early = (column + row) / 14;
						const late = 0.55 + Math.hypot(column - 1.5, row - 1.5) / 9;
						const lit =
							Math.max(
								...[early, late].map((from) =>
									t < from ? 0 : 1 - clamp((t - from) / 0.16),
								),
							) * progress;
						return {
							mesh: pad,
							tone: mix(white, black, lit),
							matrix: compose(
								face,
								place(
									(column - 1.5) * 0.7,
									(1.5 - row) * 0.7,
									0.36 - 0.07 * lit,
								),
							),
						};
					}),
				],
			};
		},
	};
}

/** SOUND VOLTEX: two knobs, four buttons and two long keys. */
export function knobs(): Scene {
	const panel = prism(roundedRectangle(2.2, 1.25, 0.16), 0.5);
	const knob = bar(0.27, 0.23, 0.36, 20);
	const mark = box(0.09, 0.04, 0.24);
	const button = box(0.56, 0.18, 0.56);
	const long = box(0.86, 0.14, 0.26);
	const chart = pattern("1 2 3 4 l 23 14 r 1 3 2 4 lr 14", 0.21);

	return {
		span: 5.6,
		center: [0, 0.5, 0],
		period: chart.period,
		frame(progress, clock) {
			const down = chart.at(progress, clock);
			const angle = Math.sin((clock / chart.period) * lap * 2) * 2.2;
			return {
				parts: [
					{ mesh: panel, tone: white, matrix: compose(slope, flat) },
					...[-1, 1].flatMap((side): Part[] => {
						const at = compose(
							slope,
							compose(place(side * 1.75, 0.25, -0.78), turn("y", side * angle)),
						);
						return [
							{ mesh: knob, tone: grey * 2, matrix: at },
							{
								mesh: mark,
								tone: white,
								matrix: compose(at, place(0, 0.37, 0.1)),
							},
						];
					}),
					...[1, 2, 3, 4].map((n) =>
						key(button, white, [(n - 2.5) * 0.74, 0.33, 0.02], down(n)),
					),
					key(long, grey * 2, [-0.62, 0.31, 0.78], down("l"), 0.07),
					key(long, grey * 2, [0.62, 0.31, 0.78], down("r"), 0.07),
				],
			};
		},
	};
}

/** osu!: a tablet, a circle, and a ring that closes in on it. */
export function tablet(): Scene {
	const slate = prism(roundedRectangle(2.15, 1.45, 0.2), 0.2);
	const area = prism(roundedRectangle(1.75, 1.15, 0.06), 0.03);
	const spot = bar(0.42, 0.42, 0.06, 26);
	const ring = prism(circle(0, 0, 0.56, 30), 0.05, [circle(0, 0, 0.48, 30)]);
	const wood = bar(0.09, 0.09, 1.7, 10);
	const tip = bar(0.02, 0.09, 0.22, 10);
	const spots: [number, number][] = [
		[-0.95, 0.35],
		[0.15, -0.45],
		[0.95, 0.4],
	];
	const beat = 0.75;

	return {
		span: 5.5,
		center: [0, 0.75, 0],
		period: beat * spots.length,
		frame(progress, clock) {
			const now = clock / beat;
			const step = Math.floor(now) % spots.length;
			const t = now % 1;
			const [x, z] = spots[step];
			const [nextX, nextZ] = spots[(step + 1) % spots.length];
			// The pen lands as the ring closes, then travels to the next circle.
			const travel = during(t, 0.55, 1);
			const lift =
				0.1 + 0.4 * Math.sin(travel * Math.PI) - 0.1 * during(t, 0.3, 0.42);
			const size = mix(1.9, 0.86, clamp(t / 0.4));
			const hit = t > 0.4 ? 1 - clamp((t - 0.4) / 0.35) : 0;
			const pen = compose(
				place(mix(x, nextX, travel), 0.62 + lift, mix(z, nextZ, travel)),
				compose(turn("x", -0.25), turn("z", -0.55)),
			);
			const parts: Part[] = [
				{ mesh: slate, tone: white, matrix: compose(slope, flat) },
				{
					mesh: area,
					tone: grey,
					matrix: compose(slope, compose(place(0, 0.1, 0), flat)),
				},
				{
					mesh: spot,
					tone: mix(white, black, hit * progress),
					matrix: compose(slope, place(x, 0.11, z)),
				},
				{ mesh: tip, tone: black, matrix: pen },
				{ mesh: wood, tone: white, matrix: compose(pen, place(0, 0.22, 0)) },
			];
			if (t < 0.4 && size * progress > 0.8) {
				parts.push({
					mesh: ring,
					tone: black,
					matrix: compose(
						slope,
						compose(place(x, 0.15, z), compose(flat, stretch(size, size, 1))),
					),
				});
			}
			return { parts };
		},
	};
}

/** GITADORA has two machines. This is the guitar, `drums` is the other. */
export function guitar(): Scene {
	const body = prism(
		[
			[-0.34, 0.98],
			[-0.62, 1.12],
			[-0.86, 0.92],
			[-0.8, 0.5],
			[-0.62, 0.2],
			[-0.78, -0.16],
			[-0.98, -0.56],
			[-0.82, -1],
			[-0.36, -1.2],
			[0.36, -1.2],
			[0.86, -0.98],
			[0.98, -0.52],
			[0.74, -0.12],
			[0.6, 0.18],
			[0.74, 0.5],
			[0.66, 0.78],
			[0.42, 0.74],
			[0.3, 0.46],
			[-0.2, 0.46],
		],
		0.3,
	);
	const plate = prism(roundedRectangle(0.42, 0.62, 0.14), 0.05);
	const neck = box(0.34, 2.1, 0.14);
	const top = prism(
		[
			[-0.17, 0],
			[0.17, 0],
			[0.3, 0.62],
			[-0.22, 0.42],
		],
		0.14,
	);
	const fret = box(0.3, 0.2, 0.1);
	const lever = box(0.14, 0.6, 0.42);
	const beat = 0.24;
	const chart = pattern("1 2 3 12 5 4 3 23 1 3 45 2", beat);

	return {
		span: 5.6,
		center: [0, 1.75, 0],
		period: chart.period,
		frame(progress, clock) {
			const down = chart.at(progress, clock);
			// The lever lies along the strings. A stroke tips it across them, and a
			// spring throws it back a little past the middle.
			const t = (clock / beat) % 1;
			const strum =
				progress *
				(t < 0.2
					? smooth(t / 0.2)
					: Math.exp((0.2 - t) * 7) * Math.cos((t - 0.2) * 11));
			const hold = compose(
				place(0, 1.3, 0),
				compose(turn("x", -0.16), turn("z", -0.42 + 0.03 * strum)),
			);
			return {
				parts: [
					{ mesh: body, tone: white, matrix: hold },
					{
						mesh: plate,
						tone: grey * 2,
						matrix: compose(hold, place(0, -0.5, 0.17)),
					},
					{
						mesh: lever,
						tone: paper,
						matrix: compose(
							hold,
							compose(
								place(0, -0.5, 0.19),
								compose(turn("y", 0.95 * strum), place(0, 0, 0.21)),
							),
						),
					},
					{
						mesh: neck,
						tone: black,
						matrix: compose(hold, place(0, 1.4, 0.12)),
					},
					{
						mesh: top,
						tone: white,
						matrix: compose(hold, place(0, 2.44, 0.12)),
					},
					...[1, 2, 3, 4, 5].map(
						(n): Part => ({
							mesh: fret,
							tone: mix(white, black, down(n)),
							matrix: compose(
								hold,
								place(0, 2.26 - (n - 1) * 0.28, 0.23 - 0.05 * down(n)),
							),
						}),
					),
				],
			};
		},
	};
}
