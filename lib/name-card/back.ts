import { type Board, createBoard, type Thing } from "@/lib/name-card/board";
import { CARDS, type Shape } from "@/lib/name-card/layout";
import { followLight } from "@/lib/name-card/light";
import type { Locale } from "@/lib/types/cv";

/** The shortest time between two pictures of a model that plays, in milliseconds. */
const PICTURE_MS = 45;
/** How fast a model starts and stops. */
const SPEED = 9;
/** Seconds between two runs of a scene that plays once. */
const REST = 0.8;

const idle = (work: () => void) =>
	window.requestIdleCallback
		? window.requestIdleCallback(work, { timeout: 200 })
		: window.setTimeout(work, 30);

interface Playing {
	progress: number;
	clock: number;
	goal: 0 | 1;
}

/**
 * Runs the board on `canvas`, which fills `face`. It moves only while `run` says so.
 * The line under the pointer waits, and the model under it plays.
 */
export function mountBack(
	face: HTMLElement,
	canvas: HTMLCanvasElement,
	shape: Shape,
	locale: Locale,
) {
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
	const listeners = new AbortController();
	const { signal } = listeners;
	const context = canvas.getContext("2d");
	const { width: units, boardLight } = CARDS[shape];

	let board: Board | undefined;
	let image = new ImageData(1, 1);
	let pixels = new Uint32Array(1);
	let isRunning = false;
	let isStale = true;
	let request = 0;
	let before = 0;
	let nextPicture = 0;
	let held: number | undefined;
	let pointed: Thing | undefined;
	const playing = new Map<Thing, Playing>();

	const wake = () => {
		isStale = true;
		if (board && !request) {
			before = performance.now();
			request = requestAnimationFrame(step);
		}
	};
	const { light } = followLight(face, units, boardLight, wake, signal);

	const play = (now: number, seconds: number) => {
		const isDue = now >= nextPicture;
		for (const [thing, state] of playing) {
			state.progress +=
				(state.goal - state.progress) * (1 - Math.exp(-SPEED * seconds));
			state.clock += seconds * state.progress;
			const isOver = !state.goal && state.progress < 0.02;
			if (!isDue && !isOver) continue;
			if (isOver) playing.delete(thing);
			const { period = 0, once } = thing.scene ?? {};
			const clock = once ? state.clock % (period + REST) : state.clock;
			board?.paint(thing, isOver ? 0 : state.progress, isOver ? 0 : clock);
			isStale = true;
		}
		if (isDue && playing.size) {
			nextPicture = now + Math.max(PICTURE_MS, (performance.now() - now) * 2.5);
		}
	};

	const step = (now: number) => {
		request = 0;
		if (!board) return;
		const seconds = Math.min(0.1, Math.max(0, now - before) / 1000);
		before = now;
		const isMoving = isRunning && !calm.matches;
		if (isMoving) {
			if (board.move(now, held)) isStale = true;
			play(now, seconds);
		}
		if (isStale) {
			board.print(pixels, light);
			context?.putImageData(image, 0, 0);
			isStale = false;
		}
		if (isMoving) request = requestAnimationFrame(step);
	};

	/** A model at a time, so that the page can answer in between. */
	const fill = (own: Board) => {
		if (signal.aborted || own !== board) return;
		const wasInSight = own.drawNext(true);
		if (!wasInSight && !own.drawNext()) return;
		if (wasInSight || isRunning) wake();
		idle(() => fill(own));
	};

	const build = () => {
		const density = window.devicePixelRatio || 1;
		// Whole screen pixels per dot keep the screen even at any zoom.
		const dot = Math.max(1, Math.floor(density + 0.4));
		const width = Math.ceil((face.clientWidth * density) / dot);
		if (!width || width === board?.width) return;
		board = createBoard(shape, locale, width);
		playing.clear();
		pointed = undefined;
		canvas.width = width;
		canvas.height = board.height;
		canvas.style.width = `${(width * dot) / density}px`;
		image = new ImageData(width, board.height);
		pixels = new Uint32Array(image.data.buffer);
		const own = board;
		idle(() => fill(own));
		wake();
	};

	const point = (event: PointerEvent) => {
		if (!board) return;
		const box = face.getBoundingClientRect();
		const scale = (units * board.unit) / box.width;
		const x = (event.clientX - box.left) * scale;
		held = (event.clientY - box.top) * scale;
		const thing = board.thingAt(x, held);
		if (thing === pointed) return;
		release();
		pointed = thing;
		if (thing) {
			const state = playing.get(thing) ?? { progress: 0, clock: 0, goal: 1 };
			state.goal = 1;
			playing.set(thing, state);
		}
	};
	const release = () => {
		const state = pointed && playing.get(pointed);
		if (state) state.goal = 0;
		pointed = undefined;
	};
	const leave = () => {
		held = undefined;
		release();
	};
	face.addEventListener("pointerdown", point, { signal });
	face.addEventListener("pointermove", point, { signal });
	face.addEventListener("pointerleave", leave, { signal });

	let settling = 0;
	const sized = new ResizeObserver(() => {
		window.clearTimeout(settling);
		// The first board is there at once, the others when the window rests.
		if (board) settling = window.setTimeout(build, 150);
		else build();
	});
	sized.observe(face);

	return {
		run(on: boolean) {
			isRunning = on;
			if (on) wake();
		},
		remove() {
			listeners.abort();
			sized.disconnect();
			window.clearTimeout(settling);
			cancelAnimationFrame(request);
		},
	};
}
