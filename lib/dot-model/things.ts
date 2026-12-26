import {
	bar,
	box,
	compose,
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
	roundedRectangle,
	type Scene,
	white,
} from "./scene";

const flat = turn("x", -Math.PI / 2);
const lap = Math.PI * 2;

/** A record player. The arm swings over and the record turns. */
export function record(): Scene {
	const plinth = prism(roundedRectangle(1.9, 1.45, 0.16), 0.42);
	const disc = bar(1.2, 1.2, 0.08, 40);
	const label = bar(0.42, 0.42, 0.03, 24);
	const mark = box(0.1, 0.03, 0.26);
	const pivot = bar(0.2, 0.2, 0.34, 16);
	const arm = box(0.09, 0.09, 1.55);
	const head = box(0.2, 0.14, 0.3);
	const turnTime = 2.2;

	return {
		span: 5.1,
		center: [0, 0.5, 0],
		period: turnTime,
		frame(progress, clock) {
			const spin = compose(
				place(-0.45, 0.42, 0.05),
				turn("y", (-clock / turnTime) * lap),
			);
			const swing = compose(
				place(1.45, 0.42, -0.95),
				turn("y", mix(0, -0.52, during(progress, 0, 1))),
			);
			return {
				parts: [
					{
						mesh: plinth,
						tone: white,
						matrix: compose(place(0, 0.21, 0), flat),
					},
					{ mesh: disc, tone: black, matrix: spin },
					{
						mesh: label,
						tone: white,
						matrix: compose(spin, place(0, 0.08, 0)),
					},
					{
						mesh: mark,
						tone: black,
						matrix: compose(spin, place(0, 0.11, 0.26)),
					},
					{ mesh: pivot, tone: grey, matrix: swing },
					{
						mesh: arm,
						tone: white,
						matrix: compose(swing, place(0, 0.3, 0.75)),
					},
					{
						mesh: head,
						tone: grey * 2,
						matrix: compose(swing, place(0, 0.24, 1.55)),
					},
				],
			};
		},
	};
}
