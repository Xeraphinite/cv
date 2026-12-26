import shapes from "./marks.generated.json";
import { compose, type Part, place, prism, turn } from "./render";
import { paper, type Scene, smooth, solid } from "./scene";

const lap = Math.PI * 2;
const facing = turn("y", 0.42);

export type MarkName = keyof typeof shapes;
export const markNames = Object.keys(shapes) as MarkName[];

/** Reads "x,y x,y|x,y x,y": an outline and then its holes. */
export const readMark = (name: MarkName) =>
	shapes[name].map((shape) =>
		shape
			.split("|")
			.map((loop) =>
				loop
					.split(" ")
					.map((point) => point.split(",").map(Number) as [number, number]),
			),
	);

/** Wheels roll and ships rock. All other logos turn around once. */
const motions: Partial<Record<MarkName, "roll" | "rock">> = {
	Kubernetes: "roll",
	React: "roll",
	Docker: "rock",
	"Claude Code": "rock",
	"Tailwind CSS": "rock",
	"UI/UX Design": "rock",
};

/** A logo or a character as a solid piece, black in front with white sides. */
export function mark(name: MarkName): Scene {
	const loops = readMark(name);
	const layers = [0.42, 0.03].map((depth) =>
		loops.map(([outline, ...holes]) => prism(outline, depth, holes)),
	);
	const height = Math.max(...loops.flatMap(([o]) => o.map(([, y]) => y)));
	const motion = motions[name] ?? "turn";
	const period = motion === "roll" ? 3.6 : 2.2;

	return {
		span: 4.4,
		center: [0, height + 0.1, 0],
		period,
		frame(progress, clock) {
			const t = (clock / period) % 1;
			const wave = Math.sin(t * lap * 2) * progress;
			const lift =
				motion === "turn"
					? Math.sin(Math.min(1, t / 0.7) * Math.PI) * 0.22 * progress
					: motion === "rock"
						? Math.abs(wave) * 0.16
						: 0;
			const spin =
				motion === "turn"
					? turn("y", smooth(t / 0.7) * lap)
					: turn("z", motion === "roll" ? -t * lap : wave * 0.16);
			const at = compose(
				place(0, height + 0.12 + lift, 0),
				compose(facing, spin),
			);
			return {
				logo: true,
				parts: [
					...layers[0].map((mesh): Part => ({ mesh, tone: paper, matrix: at })),
					...[1, -1].flatMap((side) =>
						layers[1].map(
							(mesh): Part => ({
								mesh,
								tone: solid,
								matrix: compose(at, place(0, 0, side * 0.215)),
							}),
						),
					),
				],
			};
		},
	};
}
