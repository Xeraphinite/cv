import {
	bar,
	box,
	circle,
	compose,
	identity,
	type Part,
	place,
	prism,
	turn,
} from "./render";
import {
	black,
	grey,
	mix,
	paper,
	roundedRectangle,
	type Scene,
	solid,
	white,
} from "./scene";

/** The EZ2DJ / EZ2AC cabinet: a turntable, five keys and a pedal for each player. */
export function ez2on(): Scene {
	const column = box(0.85, 1.35, 0.9),
		middle = box(1.5, 1.35, 0.5),
		door = box(1.2, 1.0, 0.04);
	const cone = prism(circle(0, 0, 0.32, 24), 0.06),
		cap = prism(circle(0, 0, 0.13, 16), 0.08);
	const pedal = box(0.58, 0.1, 0.5);
	const deck = prism(roundedRectangle(2.15, 0.66, 0.3), 0.26);
	const dish = bar(0.44, 0.44, 0.1, 28),
		hub = bar(0.13, 0.13, 0.05, 14),
		mark = box(0.06, 0.03, 0.3);
	const key = box(0.19, 0.12, 0.34),
		red = box(0.15, 0.08, 0.12);
	const head = box(2.7, 1.45, 0.6),
		glass = box(2.0, 1.12, 0.04),
		lane = box(0.72, 1.12, 0.03),
		note = box(0.16, 0.06, 0.03);
	const top = box(2.9, 1.0, 0.6),
		poster = box(0.62, 0.8, 0.05);
	const table = compose(place(0, 1.5, 0.72), turn("x", 0.24));
	const screen = compose(place(0, 2.5, 0.05), turn("x", -0.14));
	const chart = "0 2 4 1 3 02 4 13 0 24 1 3".split(" "),
		beat = 0.2;
	return {
		center: [0, 2.12, 0.2],
		period: beat * chart.length,
		frame(progress, clock) {
			const now = clock / beat,
				keys = chart[Math.floor(now) % chart.length],
				push = Math.max(0, 1 - (now % 1) * 1.4) * progress;
			const kick = Math.floor(now) % 4 === 0 ? push : 0;
			const parts: Part[] = [
				{ mesh: middle, tone: grey, matrix: place(0, 0.68, -0.15) },
				{ mesh: door, tone: white, matrix: place(0, 0.8, 0.12) },
				...[-1, 1].flatMap((s) => [
					{ mesh: column, tone: grey, matrix: place(s * 1.3, 0.68, 0.05) },
					{ mesh: cone, tone: solid, matrix: place(s * 1.3, 0.72, 0.52) },
					{ mesh: cap, tone: paper, matrix: place(s * 1.3, 0.72, 0.55) },
					{
						mesh: pedal,
						tone: white,
						matrix: compose(
							place(s * 0.4, 0.2 - kick * 0.05, 0.62),
							turn("x", 0.25 + kick * 0.15),
						),
					},
				]),
				{
					mesh: deck,
					tone: white,
					matrix: compose(table, turn("x", -Math.PI / 2)),
				},
				...[-1, 1].flatMap((s): Part[] => {
					const spin = compose(
						table,
						compose(
							place(s * 1.66, 0.13, 0.02),
							turn("y", Math.sin(clock * 5.236) * 1.1 * progress),
						),
					);
					return [
						{ mesh: dish, tone: solid, matrix: spin },
						{ mesh: hub, tone: paper, matrix: compose(spin, place(0, 0.1, 0)) },
						{
							mesh: mark,
							tone: paper,
							matrix: compose(spin, place(0, 0.11, 0.26)),
						},
						...[0, 1, 2, 3, 4].map((n): Part => {
							const down = keys.includes(String(n)) ? push : 0;
							return {
								mesh: key,
								tone: mix(n % 2 ? 0.55 : white, black, down),
								matrix: compose(
									table,
									place(
										s * 0.72 + (n - 2) * 0.2,
										0.2 - 0.08 * down,
										n % 2 ? -0.1 : 0.28,
									),
								),
							};
						}),
					];
				}),
				...[0, 1, 2, 3].map(
					(n): Part => ({
						mesh: red,
						tone: black,
						matrix: compose(table, place((n - 1.5) * 0.24, 0.17, -0.46)),
					}),
				),
				{ mesh: head, tone: black, matrix: screen },
				{ mesh: glass, tone: grey, matrix: compose(screen, place(0, 0, 0.31)) },
				...[-1, 1].map(
					(s): Part => ({
						mesh: lane,
						tone: solid,
						matrix: compose(screen, place(s * 0.52, 0, 0.34)),
					}),
				),
				{ mesh: top, tone: black, matrix: place(0, 3.72, -0.02) },
				{ mesh: poster, tone: paper, matrix: place(0, 3.72, 0.3) },
				...[-1, 1].flatMap((s) =>
					[0.24, -0.24].flatMap((y) => [
						{
							mesh: prism(circle(0, 0, 0.225, 22), 0.05, [
								circle(0, 0, 0.12, 22),
							]),
							tone: paper,
							matrix: place(s * 0.72, 3.72 + y, 0.31),
						},
						{
							mesh: prism(circle(0, 0, 0.225, 22), 0.05, [
								circle(0, 0, 0.12, 22),
							]),
							tone: paper,
							matrix: place(s * 1.18, 3.72 + y, 0.31),
						},
					]),
				),
			];
			for (let ahead = 0; ahead < 7; ahead++) {
				const step = Math.floor(now) + ahead + 1,
					height = (step - now) * 0.17 - 0.5;
				if (height > 0.5) continue;
				for (const d of chart[step % chart.length])
					for (const s of [-1, 1])
						parts.push({
							mesh: note,
							tone: paper,
							matrix: compose(
								screen,
								place(s * 0.52 + (Number(d) - 2) * 0.13, height, 0.37),
							),
						});
			}
			return {
				parts: parts.map((p) => ({
					...p,
					matrix: compose(turn("y", 0.16), p.matrix ?? identity),
				})),
			};
		},
	};
}
