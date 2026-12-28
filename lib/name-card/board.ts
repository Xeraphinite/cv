import { type SceneName, scenes } from "@/lib/dot-model";
import { screen, shade, type Vec } from "@/lib/dot-model/render";
import type { Scene } from "@/lib/dot-model/scene";
import { cast } from "@/lib/name-card/cast";
import { CARDS, type Shape } from "@/lib/name-card/layout";
import type { Light } from "@/lib/name-card/light";
import models from "@/lib/name-card/models.generated.json";
import words from "@/lib/name-card/words.generated.json";
import type { Locale } from "@/lib/types/cv";

/** The layout is drawn for these sizes and grows with the card. */
const BOARD = {
	wide: { rows: 4, pixel: 4, edge: 10, gap: 18, longest: 500 },
	tall: { rows: 8, pixel: 3, edge: 8, gap: 14, longest: 275 },
} as const;
/** Milliseconds between two steps of a line. No two neighbours keep the same time. */
const STEPS = [95, 120, 80, 105];
const PITCH = 0.45;
/** Room at both sides of a model, for the parts that move. */
const SPARE = 5;

/** How bright a model is far from the light, and what the light adds. */
const REST = 0.64;
const GAIN = 1.45;
/** Paper as the bytes of a canvas. The ink is the ground behind it. */
const PAPER = 0xfffcfdfd;
/** A model is printed in four tones only, so that the words stay the brightest. */
const TONES = [0, 0.25, 0.5, 1];
const TONE_FROM = [0.13, 0.38, 0.68];

/** One tone as a tile of the screen, eight by eight. */
const tiles = new Uint32Array(TONES.length * 64);
TONES.forEach((tone, index) => {
	for (let at = 0; at < 64; at++) {
		tiles[index * 64 + at] = tone > screen[at] ? PAPER : 0;
	}
});
const WHITE = TONES.length - 1;

/** The brightness by squared distance from the light. */
const DISTANCES = 2048;
const brightness = Float32Array.from(
	{ length: DISTANCES + 1 },
	(_, at) => REST + GAIN * (1 - at / DISTANCES) ** 1.15,
);

interface Line {
	top: number;
	height: number;
	/** The length after which it repeats. */
	width: number;
	/** What the left edge of the card shows at first. */
	left: number;
	direction: 1 | -1;
	pause: number;
	next: number;
	moved: number;
	ink: Float32Array;
	isWord: Uint8Array;
}

export interface Thing {
	line: Line;
	name: SceneName;
	x: number;
	width: number;
	/** Dots for each model unit. */
	scale: number;
	middle: Vec;
	scene?: Scene;
}

/**
 * The back of the card: four lines in the taller sense, one for each thing that
 * the owner calls themself, in three languages and with all its models. The words
 * are fixed pixels and the models are drawn one by one, those in sight first.
 */
export function createBoard(shape: Shape, locale: Locale, width: number) {
	const card = CARDS[shape];
	const unit = width / card.width;
	const height = Math.ceil(card.height * unit);
	const { rows, edge, longest } = BOARD[shape];
	const pixel = Math.max(2, Math.round(BOARD[shape].pixel * unit));
	const gap = Math.round(BOARD[shape].gap * unit);
	const top = Math.round(edge * unit);
	const lineHeight = Math.floor((height - 2 * top) / rows);
	const size = (lineHeight / 100) * (shape === "wide" ? 1.02 : 1.08);
	/** A pixel of a letter leaves a dark line to the next one. */
	const filled = pixel > 2 ? pixel - 1 : pixel;

	const ink = new Float32Array(width * height);
	const isWord = new Uint8Array(width * height);
	const things: Thing[] = [];

	const share = rows / cast.length;
	const others = (["zh", "ja", "en"] as const).filter((one) => one !== locale);
	const languages = [locale, ...others];

	const lines = Array.from({ length: rows }, (_, row): Line => {
		const [effect, names] = cast[Math.floor(row / share)];
		const own = names.filter((_, index) => index % share === row % share);
		const letters: [x: number, y: number][] = [];
		const placed: Omit<Thing, "line">[] = [];
		let x = 0;

		const say = (bitmap: string[]) => {
			const up = Math.round((lineHeight - bitmap.length * pixel) / 2);
			bitmap.forEach((bits, bitY) => {
				for (let bitX = 0; bitX < bits.length; bitX++) {
					if (bits[bitX] === "1") {
						letters.push([x + bitX * pixel, up + bitY * pixel]);
					}
				}
			});
			x += bitmap[0].length * pixel + gap;
		};
		const put = (name: SceneName | undefined) => {
			if (!name) return;
			const [scale, wide, ...middle] = models[name as keyof typeof models];
			placed.push({
				name,
				x: x - SPARE,
				width: Math.ceil(wide * size) + 2 * SPARE,
				scale: scale * size,
				middle: middle as Vec,
			});
			x = Math.ceil((x + wide * size + gap) / pixel) * pixel;
		};

		let turn = row % share;
		if (row % 2) put(own.shift());
		while (own.length) {
			const word = words[languages[turn++ % 3]][effect];
			// A word that would fill the card opens for a model.
			const isLong = word.whole[0].length * pixel > longest * unit;
			if (isLong) {
				say(word.parts[0]);
				put(own.shift());
				say(word.parts[1]);
			} else {
				say(word.whole);
			}
			put(own.shift());
			put(own.shift());
		}

		const line: Line = {
			top: top + row * lineHeight,
			height: lineHeight,
			width: Math.ceil(x / pixel) * pixel,
			left: row % 2 ? -Math.round(14 * unit) : gap,
			direction: row % 2 ? 1 : -1,
			pause: STEPS[row % STEPS.length],
			next: 0,
			moved: 0,
			ink: new Float32Array(0),
			isWord: new Uint8Array(0),
		};
		line.ink = new Float32Array(line.width * lineHeight);
		line.isWord = new Uint8Array(line.width * lineHeight);
		for (const [left, up] of letters) {
			for (let y = up; y < Math.min(up + filled, lineHeight); y++) {
				line.isWord.fill(
					1,
					y * line.width + left,
					y * line.width + left + filled,
				);
			}
		}
		things.push(...placed.map((thing) => ({ ...thing, line })));
		return line;
	});

	const wrap = (value: number, line: Line) =>
		((value % line.width) + line.width) % line.width;

	const lay = (line: Line) => {
		const from = wrap(-line.left - line.moved, line);
		for (let y = 0; y < line.height; y++) {
			const row = (line.top + y) * width;
			const own = y * line.width;
			for (let x = 0, at = from; x < width; ) {
				const length = Math.min(width - x, line.width - at);
				ink.set(line.ink.subarray(own + at, own + at + length), row + x);
				isWord.set(line.isWord.subarray(own + at, own + at + length), row + x);
				x += length;
				at = 0;
			}
		}
	};

	/** Draws a model into its line. */
	const paint = (thing: Thing, progress = 0, clock = 0) => {
		thing.scene ??= scenes[thing.name]();
		const { line, scene } = thing;
		const side = Math.max(thing.width, line.height);
		const tones = shade(scene.frame(progress, clock), {
			width: side,
			height: side,
			span: side / thing.scale,
			center: thing.middle,
			pivot: scene.center,
			yaw: 0,
			pitch: PITCH,
			dark: true,
		});
		const across = (side - thing.width) >> 1;
		const down = (side - line.height) >> 1;
		for (let y = 0; y < line.height; y++) {
			for (let x = 0; x < thing.width; x++) {
				line.ink[y * line.width + wrap(thing.x + x, line)] =
					tones[(y + down) * side + x + across];
			}
		}
		lay(line);
	};

	/** How far a model is from the card, at the start. */
	const distance = ({ line, x, width: own }: Thing) => {
		const from = x + line.left;
		return Math.max(0, Math.min(from - width, line.width - from - own));
	};
	const waiting = [...things].sort((a, b) => distance(b) - distance(a));
	lines.forEach(lay);

	return {
		width,
		height,
		unit,
		paint,
		/** Draws the next model that is missing. `false` when there is none. */
		drawNext(onlyInSight = false) {
			const next = waiting.at(-1);
			if (!next || (onlyInSight && distance(next) > 0)) return false;
			waiting.pop();
			paint(next);
			return true;
		},
		/** Moves the lines that are due. The line at `held` waits to be read. */
		move(now: number, held?: number) {
			let isMoved = false;
			for (const line of lines) {
				if (now < line.next) continue;
				if (
					held !== undefined &&
					held >= line.top &&
					held < line.top + line.height
				) {
					continue;
				}
				line.next = now + line.pause;
				line.moved += pixel * line.direction;
				lay(line);
				isMoved = true;
			}
			return isMoved;
		},
		thingAt(x: number, y: number) {
			const line = lines.find(
				(one) => y >= one.top && y < one.top + one.height,
			);
			if (!line) return;
			const at = wrap(x - line.left - line.moved, line);
			return things.find(
				(thing) =>
					thing.line === line &&
					at > thing.x + SPARE &&
					at < thing.x + thing.width - SPARE,
			);
		},
		/** The place of the light is in units of the card. */
		print(pixels: Uint32Array, light: Light) {
			const near = DISTANCES / (card.boardLight.reach * unit) ** 2;
			const lightX = light.x * unit;
			const lightY = light.y * unit;
			for (let y = 0; y < height; y++) {
				const row = (y & 7) * 8;
				const high = (y - lightY) ** 2;
				for (let x = 0; x < width; x++) {
					const at = y * width + x;
					let tone = 0;
					if (isWord[at]) {
						tone = WHITE;
					} else if (ink[at] > 0) {
						const far = ((x - lightX) ** 2 + high) * near;
						const amount =
							ink[at] *
							brightness[far > DISTANCES ? DISTANCES : Math.floor(far)];
						while (tone < WHITE && amount >= TONE_FROM[tone]) tone++;
					}
					pixels[at] = tiles[tone * 64 + row + (x & 7)];
				}
			}
		},
	};
}

export type Board = ReturnType<typeof createBoard>;
