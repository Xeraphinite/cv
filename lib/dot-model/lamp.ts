import {
	ball,
	bar,
	circle,
	compose,
	lathe,
	type Matrix,
	type Mesh,
	type Part,
	place,
	prism,
	stretch,
	turn,
} from "./render";
import {
	black,
	grey,
	mix,
	paper,
	roundedRectangle,
	type Scene,
	white,
} from "./scene";

const lap = Math.PI * 2;
/** Puts what is drawn upright flat on the table. */
const flat = turn("x", -Math.PI / 2);
/** The table stands on the ground, and the rest stands on it. */
const top = 0.2;
const facing = turn("y", 0.3);
const onTable = compose(facing, place(0, top, 0));

/** The joints of the arm, from the foot to the head. */
const foot: [number, number] = [-1.05, 0.3];
const elbow: [number, number] = [-1.5, 1.75];
const neck: [number, number] = [-0.1, 2.75];

/**
 * A lamp on a dark table, for the desk of the message wall. It is lit while a
 * note waits: a pool of light falls on a sheet, and a moth comes to it.
 */
export function lamp(): Scene {
	const table = lathe([
		[0, 0],
		[1.85, 0],
		[2, 0.12],
		[1.95, top],
		[0, top],
	]);
	const pool = prism(circle(0, 0, 1), 0.02);
	const note = prism(roundedRectangle(0.42, 0.42, 0.08), 0.03);
	const base = lathe([
		[0, 0],
		[0.56, 0],
		[0.56, 0.1],
		[0.4, 0.2],
		[0, 0.22],
	]);
	const joint = ball(0.15, 10, 6);
	const shade = lathe([
		[0.86, 0],
		[0.74, 0.22],
		[0.42, 0.62],
		[0.26, 0.86],
		[0.16, 0.98],
		[0, 1],
	]);
	const mouth = prism(circle(0, 0, 0.84), 0.02);
	const bulb = ball(0.3, 12, 8);
	const wing = prism(
		[
			[0, -0.05],
			[0.24, -0.12],
			[0.28, 0.14],
			[0.06, 0.1],
		],
		0.02,
	);
	const period = 4.8;

	const at = (mesh: Mesh, tone: number, ...steps: Matrix[]): Part => ({
		mesh,
		tone,
		matrix: [onTable, ...steps].reduceRight((inner, outer) =>
			compose(outer, inner),
		),
	});
	const rod = (from: [number, number], to: [number, number]) => {
		const [x, y] = [to[0] - from[0], to[1] - from[1]];
		return at(
			bar(0.075, 0.075, Math.hypot(x, y), 10),
			white,
			place(from[0], from[1], 0),
			turn("z", -Math.atan2(x, y)),
		);
	};

	return {
		center: [0, 1.75, 0],
		period,
		widest: 1,
		frame(progress, clock) {
			const phase = (clock / period) * lap;
			// The head bows a little to look at the sheet.
			const bow = 0.34 + 0.1 * progress;
			const head = [place(neck[0], neck[1], 0), turn("z", bow)];
			const around = [
				place(
					0.55 + Math.cos(phase) * 0.95,
					1.5 + Math.sin(phase * 3) * 0.16,
					Math.sin(phase) * 0.8,
				),
				turn("y", -phase),
				stretch(progress, progress, progress),
			];
			const flap = 0.5 + 0.7 * Math.sin(phase * 12);
			const parts = [
				// So dark that the shadow of the head does not show on it.
				{ mesh: table, tone: 1, matrix: facing },
				at(
					note,
					mix(grey * 1.6, paper, progress),
					place(0.62, 0.05, 0.3),
					turn("y", -0.24),
					flat,
				),
				at(base, white, place(foot[0], 0, 0)),
				rod(foot, elbow),
				rod(elbow, neck),
				at(joint, grey, place(elbow[0], elbow[1], 0)),
				at(joint, grey, place(neck[0], neck[1], 0)),
				at(shade, white, ...head, place(0, -0.92, 0)),
				at(
					mouth,
					mix(black, paper, progress),
					...head,
					place(0, -0.9, 0),
					flat,
				),
				at(bulb, mix(grey, paper, progress), ...head, place(0, -0.94, 0)),
			];
			if (progress > 0.02) {
				const size = 1.12 * progress;
				parts.push(
					at(
						pool,
						paper,
						place(0.5, 0.015, 0.2),
						stretch(size, 1, size * 0.92),
						flat,
					),
					at(wing, grey, ...around, turn("z", flap)),
					at(wing, grey, ...around, turn("y", Math.PI), turn("z", flap)),
				);
			}
			return { parts };
		},
	};
}
