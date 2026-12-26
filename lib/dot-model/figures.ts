import {
	bar,
	box,
	circle,
	compose,
	type Matrix,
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
	roundedRectangle,
	type Scene,
	white,
} from "./scene";

function gear(teeth: number, low: number, high: number) {
	const step = (Math.PI * 2) / teeth;
	const outline = Array.from({ length: teeth }, (_, i) =>
		(
			[
				[low, 0],
				[low, 0.28],
				[high, 0.38],
				[high, 0.72],
				[low, 0.82],
			] as const
		).map(([r, share]): [number, number] => {
			const angle = (i + share) * step;
			return [Math.cos(angle) * r, Math.sin(angle) * r];
		}),
	).flat();
	return prism(outline, 0.42, [circle(0, 0, 0.27, 20)]);
}

const ring = (count: number, radius: number, hole: number) =>
	Array.from({ length: count }, (_, i) => {
		const angle = (i / count) * Math.PI * 2 + 0.5;
		return circle(Math.cos(angle) * radius, Math.sin(angle) * radius, hole, 12);
	});

/** SPADA writes CAD assemblies, so the loose parts put themselves together. */
export function assembly(): Scene {
	const half = 1.2;
	const bolts = [-0.95, 0.95].flatMap((x) =>
		[-0.95, 0.95].map((y) => circle(x, y, 0.12, 12)),
	);
	const housing = prism(roundedRectangle(half, half, 0.28), 1, [
		circle(0, 0, 0.78),
		...bolts,
	]);
	const back = prism(circle(0, 0, 1), 0.12);
	const cover = prism(circle(0, 0, 1.05, 36), 0.24, [
		circle(0, 0, 0.3),
		...ring(6, 0.76, 0.11),
	]);
	const wheel = gear(16, 0.8, 1.03);
	const shaft = compose(turn("x", Math.PI / 2), place(0, -1.05, 0));
	const rod = bar(0.26, 0.26, 2.1, 20);
	const collar = bar(0.4, 0.4, 0.22, 20);
	const key = box(0.12, 0.12, 0.5);
	const upright = compose(place(0, half, 0), turn("y", Math.PI / 2));

	return {
		span: 5.5,
		center: [0, 1.2, 0],
		period: 0,
		frame(progress, clock) {
			const along = (apart: number, together: number, spin = 0): Matrix =>
				compose(
					upright,
					compose(place(0, 0, mix(apart, together, progress)), turn("z", spin)),
				);
			const spin = clock * 1.6;
			const axle = along(-0.15, 0.3, spin);
			return {
				parts: [
					{ mesh: housing, tone: white, matrix: along(-1.75, -0.55) },
					{ mesh: back, tone: black, matrix: along(-2.2, -1) },
					{ mesh: rod, tone: white, matrix: compose(axle, shaft) },
					{
						mesh: collar,
						tone: white,
						matrix: compose(
							axle,
							compose(turn("x", Math.PI / 2), place(0, -0.3, 0)),
						),
					},
					{
						mesh: key,
						tone: black,
						matrix: compose(axle, place(0, 0.24, 0.78)),
					},
					{ mesh: cover, tone: white, matrix: along(1.2, 0.07) },
					{ mesh: wheel, tone: grey, matrix: along(2.35, 0.72, spin) },
				],
			};
		},
	};
}

/** A person sketches, the agent builds: the pencil's circle becomes a boss. */
export function sketch(): Scene {
	const profile: [number, number][] = [
		[-1.6, 0],
		[1.6, 0],
		[1.6, 0.55],
		[-0.35, 0.55],
		...Array.from({ length: 5 }, (_, i): [number, number] => {
			const angle = ((i + 1) / 6) * (Math.PI / 2);
			return [-0.35 - Math.sin(angle) * 0.4, 0.95 - Math.cos(angle) * 0.4];
		}),
		[-0.75, 0.95],
		[-0.75, 2.1],
		[-1.6, 2.1],
	];
	const bracket = prism(profile, 1.9);
	const boss = bar(0.46, 0.46, 0.3);
	const bore = bar(0.24, 0.24, 0.02, 20);
	const sideways = turn("z", -Math.PI / 2);
	const wood = bar(0.2, 0.2, 1.9, 6);
	const cone = bar(0.05, 0.2, 0.45, 6);
	const lead = bar(0.01, 0.05, 0.15, 8);
	const band = bar(0.21, 0.21, 0.16, 16);
	const rubber = bar(0.2, 0.2, 0.26, 16);
	const spot: Vec = [0.65, 0.55, 0.05];
	const rest: Vec = [1.3, 0.55, 0.62];
	const onRim = (angle: number): Vec => [
		spot[0] + Math.cos(angle) * 0.46,
		spot[1] + 0.005,
		spot[2] + Math.sin(angle) * 0.46,
	];
	const start = 0.6;
	const length = 2.3;

	return {
		span: 5.5,
		center: [0, 1.35, 0],
		period: length,
		once: true,
		frame(_, clock) {
			const t = clamp(clock / length);
			const drawn = t === 0 || t === 1 ? 1 : during(t, 0.16, 0.62);
			const height = t === 0 ? 1 : 1 - during(t, 0, 0.12) + during(t, 0.7, 1);
			const rim = onRim(start + drawn * Math.PI * 2);
			const near = t === 0 ? 0 : during(t, 0.04, 0.16) - during(t, 0.62, 0.78);
			const lift = 0.35 * near * (1 - near) * 4;
			const tip: Matrix = compose(
				place(
					mix(rest[0], rim[0], near),
					mix(rest[1], rim[1], near) + lift,
					mix(rest[2], rim[2], near),
				),
				compose(turn("x", 0.12), turn("z", -0.5)),
			);
			const pencil = (mesh: typeof wood, tone: number, y: number) => ({
				mesh,
				tone,
				matrix: compose(tip, place(0, y, 0)),
			});
			const steps = Math.round(drawn * 90);
			return {
				parts: [
					{ mesh: bracket, tone: white },
					{
						mesh: boss,
						tone: grey,
						matrix: compose(
							place(...spot),
							stretch(1, Math.max(height, 0.001), 1),
						),
					},
					...(height > 0.5
						? [
								{
									mesh: bore,
									tone: black,
									matrix: place(spot[0], spot[1] + 0.3 * height, spot[2]),
								},
							]
						: []),
					{
						mesh: bar(0.42, 0.42, 0.14),
						tone: grey,
						matrix: compose(place(-0.75, 1.45, 0), sideways),
					},
					{
						mesh: bore,
						tone: black,
						matrix: compose(place(-0.61, 1.45, 0), sideways),
					},
					pencil(lead, black, 0),
					pencil(cone, grey, 0.15),
					pencil(wood, white, 0.6),
					pencil(band, black, 2.5),
					pencil(rubber, grey, 2.66),
				],
				strokes:
					t > 0.16 && t < 0.98
						? [
								Array.from({ length: steps }, (_, i) =>
									onRim(start + (i / 90) * Math.PI * 2),
								),
							]
						: [],
			};
		},
	};
}

/** The smart factory runs while someone watches it. */
export function factory(): Scene {
	const hall = prism(
		[
			[-1.7, 0],
			[1.7, 0],
			[1.7, 1.1],
			...[0, 1, 2].flatMap((bay): [number, number][] => [
				[1.7 - bay * 1.133, 1.75],
				[1.7 - (bay + 1) * 1.133, 1.1],
			]),
		],
		1.8,
	);
	const pane = box(0.5, 0.42, 0.04);
	const door = box(0.04, 0.8, 0.62);
	const chimney = bar(0.26, 0.2, 2.5, 20);
	const band = bar(0.225, 0.225, 0.2, 20);
	const belt = box(1.1, 0.12, 0.62);
	const crate = box(0.34, 0.34, 0.34);
	const top: Vec = [-1.25, 2.85, -0.5];
	const lap = 3.2;

	return {
		span: 5.9,
		center: [0.2, 1.75, 0],
		period: lap / 2,
		frame(progress, clock) {
			const crates = [0, 0.5].map((offset) => {
				const share = (0.76 + offset + clock / lap) % 1;
				const size = 1 - during(share, 0.93, 1);
				return {
					mesh: crate,
					tone: grey,
					matrix: compose(
						place(mix(1, 2.9, share), 0.26 + 0.17 * size, 0.35),
						stretch(size || 0.001, size || 0.001, size || 0.001),
					),
				};
			});
			return {
				parts: [
					{ mesh: hall, tone: white },
					...[-1.1, -0.15, 0.8].map((x) => ({
						mesh: pane,
						tone: black,
						matrix: place(x, 0.62, 0.91),
					})),
					{ mesh: door, tone: black, matrix: place(1.71, 0.42, 0.35) },
					{ mesh: chimney, tone: white, matrix: place(top[0], 0.3, top[2]) },
					{ mesh: band, tone: black, matrix: place(top[0], 2.45, top[2]) },
					{ mesh: belt, tone: grey, matrix: place(2.25, 0.2, 0.35) },
					...crates,
				],
				puffs:
					progress > 0.01
						? [0, 1, 2, 3, 4].map((i) => {
								const age = (clock / 2.6 + i / 5) % 1;
								return {
									at: [
										top[0] + 0.7 * age ** 1.5,
										top[1] + 1.15 * age,
										top[2] + 0.1 * Math.sin(i * 2 + age * 3),
									] as Vec,
									radius: 0.14 + 0.3 * age,
									opacity: progress * Math.min(1, age * 6) * (1 - age),
								};
							})
						: [],
			};
		},
	};
}
