"use client";

import {
	type DragEvent,
	type PointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { playSoftly } from "@/lib/sound";

/** A spring that goes a little too far and comes back, like thick paper. */
const STIFFNESS = 150;
const DAMPING = 17;
/** Degrees for each pixel of a drag. */
const TURN = 0.55;
const LEAN = 0.18;
const MOST_LEAN = 22;
/** How far the card leans towards a mouse that only passes over it. */
const REGARD = 8;
/** The portrait stands a little in front of the paper, in pixels per degree. */
const DEPTH = 0.22;
const TAP_PX = 6;
/** How much of a throw counts, in milliseconds of its speed. */
const THROW_MS = 160;
/** What is turned by itself, and what a tap is for. A link can still be pulled. */
const OWN_DRAG = ".cv-model";
const OWN_TAP = "a, .cv-bio-mark";

const isStill = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Turns a card with two sides by hand. The angles are in degrees. */
export function useTurningCard() {
	const sheet = useRef<HTMLDivElement>(null);
	const figure = useRef<HTMLDivElement>(null);
	const [side, setSide] = useState<"front" | "back">("front");
	const state = useRef({
		angle: { x: 0, y: 0 },
		speed: { x: 0, y: 0 },
		goal: { x: 0, y: 0 },
		/** The side it comes to rest on, in half turns. */
		half: 0,
		frame: 0,
		time: 0,
		drag: undefined as
			| {
					id: number;
					from: { x: number; y: number };
					angle: { x: number; y: number };
					last: { x: number; time: number };
					/** Degrees for each millisecond. */
					speed: number;
					moved: boolean;
			  }
			| undefined,
	});

	useEffect(() => () => cancelAnimationFrame(state.current.frame), []);

	const paint = () => {
		const { angle, half, drag } = state.current;
		const lean = angle.y - half * 180;
		const atRest =
			!drag && Math.abs(lean) < 0.01 && Math.abs(angle.x) < 0.01 && !(half % 2);
		if (sheet.current) {
			// Not every browser hides the back of a face by itself.
			const isFront = Math.cos((angle.y * Math.PI) / 180) >= 0;
			const [front, back] = sheet.current.children as Iterable<HTMLElement>;
			front.style.visibility = isFront ? "" : "hidden";
			back.style.visibility = isFront ? "" : "visible";
			// Without a transform the text and the dots are as sharp as the page.
			sheet.current.style.transform = atRest
				? ""
				: `rotateX(${angle.x}deg) rotateY(${angle.y}deg)`;
		}
		if (figure.current) {
			const shift = Math.max(-30, Math.min(30, lean)) * DEPTH;
			figure.current.style.transform =
				atRest || half % 2 ? "" : `translateX(${shift}px)`;
		}
	};

	const step = (now: number) => {
		const current = state.current;
		const seconds = Math.min(32, now - current.time) / 1000;
		current.time = now;
		let isMoving = false;
		for (const axis of ["x", "y"] as const) {
			const away = current.goal[axis] - current.angle[axis];
			current.speed[axis] +=
				(away * STIFFNESS - current.speed[axis] * DAMPING) * seconds;
			current.angle[axis] += current.speed[axis] * seconds;
			if (Math.abs(away) > 0.02 || Math.abs(current.speed[axis]) > 0.05) {
				isMoving = true;
			} else {
				current.angle[axis] = current.goal[axis];
				current.speed[axis] = 0;
			}
		}
		paint();
		current.frame = isMoving ? requestAnimationFrame(step) : 0;
	};

	const settle = () => {
		const current = state.current;
		if (isStill()) {
			current.angle = { ...current.goal };
			paint();
			return;
		}
		if (current.frame) return;
		current.time = performance.now();
		current.frame = requestAnimationFrame(step);
	};

	const restOn = (half: number) => {
		const current = state.current;
		if (half !== current.half) playSoftly("page", 0.3);
		current.half = half;
		current.goal = { x: 0, y: half * 180 };
		setSide(half % 2 ? "back" : "front");
		settle();
	};

	const flip = (direction = 1) => restOn(state.current.half + direction);

	const release = (event: PointerEvent, isTap: boolean) => {
		const { drag, angle, half, speed } = state.current;
		if (!drag || drag.id !== event.pointerId) return;
		state.current.drag = undefined;
		if (!drag.moved) {
			if (!isTap || (event.target as Element).closest(OWN_TAP)) return settle();
			const box = event.currentTarget.getBoundingClientRect();
			flip(event.clientX < box.left + box.width / 2 ? -1 : 1);
			return;
		}
		// A finger that stopped before it let go throws nothing.
		const thrown =
			event.timeStamp - drag.last.time > 80 ? 0 : drag.speed * THROW_MS;
		speed.y = thrown ? drag.speed * 1000 : 0;
		const next = Math.round((angle.y + thrown) / 180);
		restOn(Math.max(half - 1, Math.min(half + 1, next)));
	};

	const handlers = {
		onPointerDown(event: PointerEvent<HTMLDivElement>) {
			if (event.button !== 0 || state.current.drag) return;
			if ((event.target as Element).closest(OWN_DRAG)) return;
			const current = state.current;
			cancelAnimationFrame(current.frame);
			current.frame = 0;
			current.drag = {
				id: event.pointerId,
				from: { x: event.clientX, y: event.clientY },
				angle: { ...current.angle },
				last: { x: event.clientX, time: event.timeStamp },
				speed: 0,
				moved: false,
			};
		},
		onPointerMove(event: PointerEvent<HTMLDivElement>) {
			const current = state.current;
			const { drag } = current;
			if (!drag) {
				if (event.pointerType !== "mouse" || isStill()) return;
				const box = event.currentTarget.getBoundingClientRect();
				const x = (event.clientX - box.left) / box.width - 0.5;
				const y = (event.clientY - box.top) / box.height - 0.5;
				current.goal = {
					x: -y * REGARD,
					y: current.half * 180 + x * REGARD * 2,
				};
				settle();
				return;
			}
			if (drag.id !== event.pointerId) return;
			const x = event.clientX - drag.from.x;
			const y = event.clientY - drag.from.y;
			if (!drag.moved && Math.hypot(x, y) < TAP_PX) return;
			if (!drag.moved) {
				// Not before, because a captured press never reaches the link under it.
				event.currentTarget.setPointerCapture(event.pointerId);
				drag.moved = true;
			}
			const time = event.timeStamp - drag.last.time;
			if (time > 0) {
				const speed = ((event.clientX - drag.last.x) * TURN) / time;
				drag.speed = drag.speed * 0.4 + speed * 0.6;
				drag.last = { x: event.clientX, time: event.timeStamp };
			}
			current.speed = { x: 0, y: 0 };
			current.angle = {
				x: Math.max(-MOST_LEAN, Math.min(MOST_LEAN, drag.angle.x - y * LEAN)),
				y: drag.angle.y + x * TURN,
			};
			paint();
		},
		onPointerUp: (event: PointerEvent<HTMLDivElement>) => release(event, true),
		onPointerCancel: (event: PointerEvent<HTMLDivElement>) =>
			release(event, false),
		onDragStart: (event: DragEvent) => event.preventDefault(),
		onPointerLeave() {
			const current = state.current;
			if (current.drag?.moved) return;
			current.drag = undefined;
			current.goal = { x: 0, y: current.half * 180 };
			settle();
		},
	};

	return { side, flip, sheet, figure, handlers };
}
