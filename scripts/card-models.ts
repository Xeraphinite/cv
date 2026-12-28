/**
 * Measures the models on the back of the name card, so that a phone does not have
 * to: `pnpm exec tsx scripts/card-models.ts`. For a line of 100 dots it writes the
 * dots for each model unit, the width, and the point that belongs in the middle.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { scenes } from "../lib/dot-model";
import { sight } from "../lib/dot-model/render";
import { cast } from "../lib/name-card/cast";

const PITCH = 0.45;
/** How large a model looks in the line, and the most room that it gets. */
const LOOK = 60;
const ROOM = { width: 118, height: 91 };

const round = (value: number) => Number(value.toFixed(3));

export function measureCast() {
	return Object.fromEntries(
		cast
			.flatMap(([, names]) => names)
			.map((name) => {
				const scene = scenes[name]();
				const box = sight(scene.frame(0, 0), PITCH, scene.center);
				const scale = Math.min(
					LOOK / box.size,
					ROOM.width / box.width,
					ROOM.height / box.height,
				);
				return [name, [scale, box.width * scale, ...box.middle].map(round)];
			}),
	);
}

const file = fileURLToPath(import.meta.url);
if (process.argv[1] === file) {
	writeFileSync(
		join(file, "../../lib/name-card/models.generated.json"),
		`${JSON.stringify(measureCast())}\n`,
	);
}
