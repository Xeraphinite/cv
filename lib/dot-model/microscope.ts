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
	paper,
	roundedRectangle,
	type Scene,
	solid,
	white,
} from "./scene";

/** Seconds for one look: down, sharp for a while, and up again. */
const LOOK = 2.6;
/** The tube stands over this place, behind the edge of the stage. */
const AXIS = 0.42;

/** A student's microscope. The tube comes down to focus, and something moves. */
export function microscope(): Scene {
	const foot = prism(roundedRectangle(1.45, 0.92, 0.34), 0.34);
	const flat = turn("x", -Math.PI / 2);
	// The arm from the side: up behind the stage and forward to the tube.
	const arm = prism(
		[
			[-1.3, 0.3],
			[-0.62, 0.3],
			[-0.66, 1.1],
			[-0.78, 1.7],
			[-0.66, 2.2],
			[-0.3, 2.5],
			[0.2, 2.56],
			[0.2, 3.1],
			[-0.46, 3.04],
			[-1.04, 2.68],
			[-1.36, 2.1],
			[-1.38, 1.2],
		],
		0.5,
	);
	const stage = box(1.7, 0.14, 1.5);
	const glass = box(1.16, 0.05, 0.44);
	const cell = bar(0.09, 0.09, 0.02, 12);
	const lamp = lathe([
		[0.42, 0],
		[0.42, 0.16],
		[0.26, 0.34],
		[0, 0.34],
	]);
	const wheel = prism(roundedRectangle(0.3, 0.3, 0.3), 0.2);
	const notch = box(0.08, 0.2, 0.04);
	const tube: [ReturnType<typeof bar>, number, number][] = [
		[bar(0.1, 0.17, 0.4, 16), grey, 1.78],
		[bar(0.38, 0.38, 0.2, 24), black, 2.16],
		[bar(0.3, 0.3, 1.16, 24), white, 2.36],
		[bar(0.35, 0.35, 0.12, 24), black, 3.5],
		[bar(0.2, 0.2, 0.34, 20), white, 3.62],
		[bar(0.27, 0.27, 0.2, 20), black, 3.94],
	];

	return {
		center: [0, 1.95, 0],
		period: LOOK,
		frame(progress, clock) {
			const t = (clock % LOOK) / LOOK;
			const down = (during(t, 0.02, 0.26) - during(t, 0.76, 1)) * progress;
			// Under the lens the one cell becomes two.
			const apart = (during(t, 0.32, 0.6) - during(t, 0.8, 1)) * progress;
			const drop = down * 0.3;
			const parts: Part[] = [
				{
					mesh: foot,
					tone: grey * 1.3,
					matrix: compose(place(-0.05, 0.17, 0), flat),
				},
				{ mesh: arm, tone: grey * 1.3 },
				{ mesh: lamp, tone: white, matrix: place(AXIS, 0.34, 0) },
				{ mesh: stage, tone: black, matrix: place(0.24, 1.3, 0) },
				{ mesh: glass, tone: paper, matrix: place(AXIS, 1.4, 0.18) },
				...[-1, 1].map((side) => ({
					mesh: cell,
					tone: solid,
					matrix: place(AXIS + side * 0.17 * apart, 1.43, 0.18),
				})),
				...tube.map(([mesh, tone, y]) => ({
					mesh,
					tone,
					matrix: place(AXIS, y - drop, 0),
				})),
				...[1, -1].flatMap((side) => {
					const spin = compose(
						place(-1.02, 1.72, side * 0.36),
						turn("z", -down * 2.4),
					);
					return [
						{ mesh: wheel, tone: black, matrix: spin },
						{
							mesh: notch,
							tone: paper,
							matrix: compose(spin, place(0, 0.16, side * 0.1)),
						},
					];
				}),
			];
			return { parts };
		},
	};
}
