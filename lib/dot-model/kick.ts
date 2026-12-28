import { readMark } from "./marks";
import { compose, type Part, place, prism, turn } from "./render";
import {
	black,
	during,
	grey,
	mix,
	roundedRectangle,
	type Scene,
	solid,
	white,
} from "./scene";

/** One slide there and back, in seconds. */
const lap = 3.4;
const travel = 0.5;
/** How much of the traced size a character has on the key. */
const SHARE = 0.63;
const facing = turn("y", 0.42);

/** A character as thin pieces that lie on a face of the key. */
const print = (name: "漢" | "한") =>
	readMark(name).map(([outline, ...holes]) => {
		const [front, ...inside] = [outline, ...holes].map((loop) =>
			loop.map(([x, y]): [number, number] => [x * SHARE, y * SHARE]),
		);
		return prism(front, 0.05, inside);
	});

/**
 * The slider of Kick. Its key says 漢, and it turns to 한 on the way: the better
 * a word is known, the fewer Chinese characters it needs.
 */
export function kick(): Scene {
	const key = prism(roundedRectangle(1, 1, 0.24), 0.46);
	const rail = prism(roundedRectangle(1.62, 0.42, 0.4), 0.16);
	const groove = prism(roundedRectangle(1.36, 0.1, 0.1), 0.02);
	const sides = [print("漢"), print("한")];
	const flat = turn("x", -Math.PI / 2);

	return {
		center: [0, 1.15, 0],
		period: lap,
		frame(_, clock) {
			const t = (clock / lap) % 1;
			const known = during(t, 0.02, 0.32) - during(t, 0.6, 0.9);
			const at = compose(
				facing,
				compose(
					place(
						mix(-travel, travel, known),
						1.28 + Math.sin(known * Math.PI) * 0.14,
						0,
					),
					turn("y", known * Math.PI),
				),
			);
			return {
				parts: [
					{
						mesh: rail,
						tone: grey,
						matrix: compose(facing, compose(place(0, 0.08, 0), flat)),
					},
					{
						mesh: groove,
						tone: black,
						matrix: compose(facing, compose(place(0, 0.17, 0), flat)),
					},
					{ mesh: key, tone: white, matrix: at },
					...sides.flatMap((meshes, side) =>
						meshes.map(
							(mesh): Part => ({
								mesh,
								tone: solid,
								matrix: compose(
									at,
									compose(turn("y", side * Math.PI), place(0, 0, 0.245)),
								),
							}),
						),
					),
				],
			};
		},
	};
}
