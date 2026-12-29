import { arcaea } from "./arcaea";
import { switch2 } from "./console";
import { ez2on } from "./ez2on";
import { assembly, factory, sketch } from "./figures";
import { parasol, racer } from "./flights";
import { decks, guitar, knobs, panels, tablet } from "./games";
import { arcade, joystick, television } from "./general";
import { drums } from "./gitadora";
import { keycap } from "./keycap";
import { kick } from "./kick";
import { kirby } from "./kirby";
import { lamp } from "./lamp";
import { djmax } from "./logos";
import { type MarkName, mark, markNames } from "./marks";
import { microscope } from "./microscope";
import { mathis, otome } from "./otome";
import { popkun, popn } from "./popn";
import type { Scene } from "./scene";
import { bibimbap, dimsum, gongfu, noodles, sushi, zongzi } from "./table";
import { record } from "./things";
import { blocks, clapper } from "./toys";
import { gpu, laptop, page, ship } from "./work";

const drawn = {
	// The site itself
	keycap,
	lamp,
	// About
	microscope,
	// Papers
	assembly,
	sketch,
	factory,
	// The project
	kick,
	// Skills
	laptop,
	gpu,
	ship,
	page,
	// Trivia, before a name is pointed at
	arcade,
	television,
	joystick,
	// Trivia
	popn,
	popkun,
	guitar,
	drums,
	decks,
	panels,
	knobs,
	djmax,
	ez2on,
	tablet,
	arcaea,
	blocks,
	record,
	clapper,
	kirby,
	racer,
	parasol,
	noodles,
	dimsum,
	gongfu,
	sushi,
	bibimbap,
	zongzi,
	switch2,
	otome,
	mathis,
};

export type SceneName = keyof typeof drawn | `mark:${MarkName}`;

/** Every model by name. `mark:Docker` is the logo of a skill as a solid. */
export const scenes = {
	...drawn,
	...Object.fromEntries(
		markNames.map((name) => [`mark:${name}`, () => mark(name)]),
	),
} as Record<SceneName, () => Scene>;
