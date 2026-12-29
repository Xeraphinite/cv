import { measure, render, sight, type Vec } from "./render";
import { clamp, type Scene } from "./scene";

const restPitch = 0.45;
/** The share of the handle that a model may fill at rest. */
const fill = { width: 0.92, height: 0.83 };
/** How large every model looks, as a share of the room it may fill. See `sight`. */
const even = { width: 0.53, height: 0.69 };
/** Radians per pixel dragged. */
const drag = 0.012;
/** How long a tap keeps a model running, in milliseconds. */
const tapRun = 2600;

/** How long one model takes to dissolve into another, in milliseconds. */
const dissolve = 260;
/** A coarse screen that decides which dots change first. */
const screen = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export interface Model {
	/** Replace the model, dot by dot. */
	show: (create: () => Scene) => void;
	/** Run or rest the scene, as if the pointer were on the model. */
	play: (on: boolean) => void;
	/** Hold one of its sides to the front, or let it go back to the first. */
	face: (side?: number) => void;
	remove: () => void;
}

const wholeTurn = Math.PI * 2;

const near = (value: number, goal: number) => Math.abs(value - goal) < 0.002;

/**
 * Draws a model on `canvas` and lets `handle` turn it.
 *
 * Nothing runs at rest: the picture is drawn once and stays. Pointing at the
 * model plays its scene, and dragging turns it. When released it swings back,
 * so the page always comes to rest at the same view. The arrow keys turn it
 * only when the handle is a slider.
 */
export function mountModel(
	handle: HTMLElement,
	canvas: HTMLCanvasElement,
	create: () => Scene,
	/** As large as the handle allows, for a model that has no neighbours. */
	alone = false,
): Model | undefined {
	let scene = create();
	const context = canvas.getContext("2d");
	if (!context) {
		return;
	}
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
	const listeners = new AbortController();
	const { signal } = listeners;

	let image = new ImageData(1, 1);
	let pixels = new Uint32Array(1);
	let ink = 0;
	let dark = false;

	let span = 1;
	let middle: Vec = scene.center;

	let yaw = 0;
	let yawSpeed = 0;
	let yawRest = 0;
	let pitch = restPitch;
	let pitchSpeed = 0;
	let pitchRest = restPitch;
	let progress = 0;
	let progressSpeed = 0;
	let clock = 0;
	let active = false;
	let finished = false;
	let grabbed = false;
	let travelled = 0;
	/** A key under a finger or under the space bar. */
	let pressed = false;
	let down = 0;
	let downSpeed = 0;
	let since = 1;
	let request = 0;
	let before = 0;
	let tap = 0;
	let held: number | undefined;
	let previous: Uint32Array | undefined;
	let changed = 0;
	let isBlank = true;

	/** Shows every model as large to the eye as the others, in the middle of the handle. */
	const fitScene = () => {
		const widest = scene.frame(scene.widest ?? 0, 0);
		const width = handle.clientWidth * fill.width;
		const height = handle.clientHeight * fill.height;
		if (!width || !height) return;
		if (alone) {
			const box = measure(widest, restPitch, scene.center);
			middle = box.middle;
			span =
				Math.max(box.width / width, box.height / height) * canvas.clientWidth;
			return;
		}
		const box = sight(scene.frame(0, 0), restPitch, scene.center, widest);
		middle = box.middle;
		span =
			Math.max(
				box.width / width,
				box.height / height,
				box.size / Math.min(width * even.width, height * even.height),
				box.reach.width / canvas.clientWidth,
				box.reach.height / canvas.clientHeight,
			) * canvas.clientWidth;
	};

	const draw = () => {
		render(
			scene.frame(progress, clock, { down, since }),
			{
				width: canvas.width,
				height: canvas.height,
				span,
				center: middle,
				pivot: scene.center,
				yaw,
				pitch,
				dark,
			},
			ink,
			pixels,
		);
		if (previous) {
			const share = clamp((performance.now() - changed) / dissolve);
			const { width } = canvas;
			for (let i = 0; i < pixels.length; i++) {
				const row = Math.floor(i / width);
				if (screen[(row % 4) * 4 + ((i % width) % 4)] >= share * 16) {
					pixels[i] = previous[i];
				}
			}
			if (share === 1) {
				previous = undefined;
			}
		}
		context.putImageData(image, 0, 0);
	};

	const turns = handle.role === "slider";
	const announce = (angle: number) => {
		if (!turns) return;
		const degrees = Math.round((angle * 180) / Math.PI);
		const value = ((degrees % 360) + 360) % 360;
		handle.setAttribute("aria-valuenow", String(value));
		handle.setAttribute("aria-valuetext", `${value}°`);
	};

	/** Rests with a side to the front, the short way round from the first one. */
	const turnTo = (side: number) => {
		const count = scene.sides?.count ?? 1;
		const steps = side > count / 2 ? side - count : side;
		yawRest = (Math.round(yawRest / wholeTurn) - steps / count) * wholeTurn;
	};

	const step = (now: number) => {
		// The first frame can carry a time from just before it was requested.
		const seconds = Math.min(0.04, Math.max(0, now - before) / 1000);
		before = now;
		const goal = active ? 1 : 0;
		progressSpeed += ((goal - progress) * 64 - progressSpeed * 16) * seconds;
		progress += progressSpeed * seconds;

		// A model without a period winds down. Others play on to their rest frame.
		if (scene.period === 0) {
			clock += seconds * Math.max(0, progress);
		} else if (active ? !finished : clock > 0) {
			const next = clock + seconds;
			const laps = Math.floor(next / scene.period);
			const ends = laps > Math.floor(clock / scene.period);
			if (ends && (scene.once || !active)) {
				clock = 0;
				finished = true;
			} else {
				clock = next;
			}
		}

		// Once a hand has turned it, it stays there until the pointer leaves.
		if (scene.sides && active && !finished && !grabbed && held === undefined) {
			turnTo(scene.sides.at(clock));
		}

		// It goes down with the finger and jumps when the finger leaves it.
		if (pressed) {
			down += (1 - down) * (1 - Math.exp(-38 * seconds));
			downSpeed = 0;
		} else {
			downSpeed += (-down * 420 - downSpeed * 13) * seconds;
			down += downSpeed * seconds;
			since = Math.min(1, since + seconds);
		}

		if (!grabbed) {
			yawSpeed += ((yawRest - yaw) * 14 - yawSpeed * 5.6) * seconds;
			yaw += yawSpeed * seconds;
			pitchSpeed += ((pitchRest - pitch) * 14 - pitchSpeed * 5.6) * seconds;
			pitch += pitchSpeed * seconds;
		}

		const still =
			!grabbed &&
			!previous &&
			near(yaw, yawRest) &&
			near(yawSpeed, 0) &&
			near(pitch, pitchRest) &&
			near(progress, goal) &&
			near(down, pressed ? 1 : 0) &&
			near(downSpeed, 0) &&
			(pressed || since === 1) &&
			(active ? finished : scene.period === 0 || clock === 0);
		if (still) {
			yaw = yawRest;
			pitch = pitchRest;
			progress = goal;
			yawSpeed = 0;
			pitchSpeed = 0;
			progressSpeed = 0;
			down = pressed ? 1 : 0;
			downSpeed = 0;
		}
		draw();
		request = still ? 0 : requestAnimationFrame(step);
	};
	const wake = () => {
		if (calm.matches) {
			progress = active && scene.period === 0 ? 1 : 0;
			clock = 0;
			down = pressed ? 1 : 0;
			since = 1;
			yaw = grabbed ? yaw : yawRest;
			pitch = grabbed ? pitch : pitchRest;
			draw();
		} else if (!request) {
			before = performance.now();
			request = requestAnimationFrame(step);
		}
	};
	const play = (on: boolean) => {
		window.clearTimeout(tap);
		if (on !== active) {
			active = on;
			finished = on ? false : finished;
			if (scene.sides && !on) {
				turnTo(held ?? 0);
				announce(yawRest);
			}
			wake();
		}
	};
	const push = (on: boolean) => {
		if (on === pressed || (on && !scene.isKey)) return;
		pressed = on;
		wake();
	};
	/** Lets the key go. `isTyped` says that it was a press and not a turn. */
	const letGo = (isTyped: boolean) => {
		if (pressed && isTyped) since = 0;
		push(false);
	};
	const show = (next: () => Scene) => {
		scene = next();
		fitScene();
		clock = 0;
		finished = false;
		if (pixels.length > 1 && !calm.matches) {
			previous = pixels.slice();
			changed = performance.now();
		}
		wake();
	};
	const face = (side?: number) => {
		if (side === held) return;
		held = side;
		turnTo(side ?? 0);
		announce(yawRest);
		wake();
	};
	const restLater = () => {
		window.clearTimeout(tap);
		tap = window.setTimeout(() => play(false), tapRun);
	};
	const playForTap = () => {
		play(true);
		restLater();
	};

	const fit = () => {
		const density = window.devicePixelRatio || 1;
		// Whole screen pixels per dot keep the screen even at any zoom.
		const size = Math.max(1, Math.floor(density + 0.4));
		const width = Math.round((canvas.clientWidth * density) / size);
		const height = Math.round((canvas.clientHeight * density) / size);
		if (!width || !height) {
			return;
		}
		if (width !== canvas.width || height !== canvas.height) {
			canvas.width = width;
			canvas.height = height;
			image = context.createImageData(width, height);
			pixels = new Uint32Array(image.data.buffer);
			previous = undefined;
			if (isBlank && !calm.matches) {
				// The first print comes out of the paper, dot by dot.
				previous = pixels.slice();
				changed = performance.now();
				wake();
			}
			isBlank = false;
		}
		fitScene();
		draw();
	};
	/** Reads the page colours and reports whether they changed. */
	const recolor = () => {
		const previous = ink;
		const [red, green, blue] = (
			getComputedStyle(handle).color.match(/[\d.]+/g) ?? ["0", "0", "0"]
		).map(Number);
		ink = ((255 << 24) | (blue << 16) | (green << 8) | red) >>> 0;
		dark = document.documentElement.classList.contains("dark");
		return ink !== previous;
	};

	let lastX = 0;
	let lastY = 0;
	let lastTime = 0;
	let released = 0;
	handle.addEventListener(
		"pointerdown",
		(event) => {
			if (event.button !== 0) {
				return;
			}
			handle.setPointerCapture(event.pointerId);
			grabbed = true;
			handle.dataset.grabbed = "";
			lastX = event.clientX;
			lastY = event.clientY;
			lastTime = event.timeStamp;
			travelled = 0;
			yawSpeed = 0;
			pitchSpeed = 0;
			push(true);
			wake();
		},
		{ signal },
	);
	handle.addEventListener(
		"pointermove",
		(event) => {
			if (!grabbed) {
				return;
			}
			const x = event.clientX - lastX;
			const y = event.pointerType === "touch" ? 0 : event.clientY - lastY;
			const seconds = Math.max(0.004, (event.timeStamp - lastTime) / 1000);
			travelled += Math.abs(x) + Math.abs(y);
			if (travelled > 6) letGo(false);
			yaw += x * drag;
			pitch = Math.min(1.2, Math.max(0.12, pitch + y * drag * 0.7));
			yawSpeed = yawSpeed * 0.6 + ((x * drag) / seconds) * 0.4;
			lastX = event.clientX;
			lastY = event.clientY;
			lastTime = event.timeStamp;
			if (event.pointerType === "touch" && travelled > 6 && !active) {
				play(true);
			}
			announce(yaw);
			wake();
		},
		{ signal },
	);
	const release = (event: PointerEvent) => {
		if (!grabbed) {
			return;
		}
		grabbed = false;
		letGo(event.type === "pointerup");
		released = event.timeStamp;
		delete handle.dataset.grabbed;
		if (event.timeStamp - lastTime > 90) {
			yawSpeed = 0;
		}
		yawSpeed = Math.min(14, Math.max(-14, yawSpeed));
		// A throw may carry the model through whole turns before it settles.
		const turn = wholeTurn / (scene.sides?.count ?? 1);
		if (scene.sides && travelled > 6) finished = true;
		if (calm.matches && !scene.sides) {
			// Swinging back is motion, so the model stays where it was left.
			yawRest = yaw;
			pitchRest = pitch;
		} else {
			yawRest = Math.round((yaw + yawSpeed * 0.22) / turn) * turn;
			pitchRest = restPitch;
		}
		announce(yawRest);
		if (scene.isKey && event.pointerType === "touch" && travelled <= 6) {
			// It has answered the finger already.
			play(false);
		} else if (event.pointerType === "touch" && event.type === "pointerup") {
			playForTap();
		} else if (event.pointerType === "touch") {
			play(false);
		}
		wake();
	};
	handle.addEventListener("pointerup", release, { signal });
	handle.addEventListener("pointercancel", release, { signal });
	handle.addEventListener(
		"pointerenter",
		(event) => event.pointerType !== "touch" && play(true),
		{ signal },
	);
	handle.addEventListener(
		"pointerleave",
		(event) => {
			if (event.pointerType === "touch") return;
			// The hand let go beside the block. Leave time to read the new side.
			const isThrown = travelled > 6 && event.timeStamp - released < 100;
			if (scene.sides && isThrown) restLater();
			else play(false);
		},
		{ signal },
	);
	handle.addEventListener(
		"focus",
		() => handle.matches(":focus-visible") && play(true),
		{ signal },
	);
	handle.addEventListener(
		"blur",
		() => {
			if (!calm.matches) {
				yawRest = Math.round(yawRest / wholeTurn) * wholeTurn;
				pitchRest = restPitch;
				announce(yawRest);
			}
			letGo(false);
			play(false);
			wake();
		},
		{ signal },
	);
	handle.addEventListener(
		"keyup",
		(event) => {
			if (event.key === " " || event.key === "Enter") letGo(true);
		},
		{ signal },
	);
	handle.addEventListener(
		"keydown",
		(event) => {
			if (scene.isKey && (event.key === " " || event.key === "Enter")) {
				event.preventDefault();
				push(true);
				return;
			}
			if (!turns) return;
			// The left key shows what is on the left of a block with sides.
			const turn = scene.sides ? -wholeTurn / scene.sides.count : Math.PI / 12;
			if (scene.sides) finished = true;
			if (event.key === "ArrowLeft") {
				yawRest -= turn;
			} else if (event.key === "ArrowRight") {
				yawRest += turn;
			} else if (event.key === "ArrowUp") {
				pitchRest = Math.min(1.2, pitchRest + 0.15);
			} else if (event.key === "ArrowDown") {
				pitchRest = Math.max(0.12, pitchRest - 0.15);
			} else if (event.key === "Home") {
				yawRest = 0;
				pitchRest = restPitch;
			} else {
				return;
			}
			event.preventDefault();
			announce(yawRest);
			wake();
		},
		{ signal },
	);
	window.addEventListener("resize", fit, { signal });

	recolor();
	const sized = new ResizeObserver(fit);
	// The first print waits until the model is close to the viewport.
	const seen = new IntersectionObserver(
		(entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				seen.disconnect();
				sized.observe(handle);
			}
		},
		{ rootMargin: "400px" },
	);
	seen.observe(handle);
	const themed = new MutationObserver(() => {
		if (recolor() && pixels.length > 1) {
			draw();
		}
	});
	themed.observe(document.documentElement, { attributeFilter: ["class"] });
	const remove = () => {
		listeners.abort();
		seen.disconnect();
		sized.disconnect();
		themed.disconnect();
		window.clearTimeout(tap);
		cancelAnimationFrame(request);
	};
	return { show, play, face, remove };
}
