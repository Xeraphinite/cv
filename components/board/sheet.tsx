"use client";

import {
	type KeyboardEvent,
	type PointerEvent as ReactPointerEvent,
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { useTranslations } from "next-intl";
import { useSoundPreferences } from "@/components/sound-provider";
import { Icon } from "@/components/ui/icon";
import { paint, strokesOf } from "@/lib/board/draw";
import {
	type Color,
	type Item,
	isStamp,
	type Line,
	MAX_DRAWING,
	PENS,
	type Point,
	packPoints,
	SHEET,
	type Stamp,
} from "@/lib/board/post";
import { landPen, liftPen, movePen, readyPen } from "@/lib/pen-sound";
import { knock } from "@/lib/touch";
import { useIsDark } from "@/lib/use-is-dark";
import { StickerPreview } from "./sticker";

export type Tool = "pen" | "eraser" | "stamps";

/** In units of the sheet. */
const NEAR = 4;
const ERASER = 16;
const SMALLEST = 80;
const LARGEST = 1400;

const isFull = (items: Item[]) => JSON.stringify(items).length > MAX_DRAWING;

const turned = (x: number, y: number, degrees: number) => {
	const angle = (degrees * Math.PI) / 180;
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	return [x * cos - y * sin, x * sin + y * cos];
};

const holds = (stamp: Stamp, x: number, y: number) => {
	const [dx, dy] = turned(x - stamp.x, y - stamp.y, -stamp.turn);
	return Math.max(Math.abs(dx), Math.abs(dy)) < stamp.size / 2;
};

/** The same sticker elsewhere, but never out of reach. */
function placed(stamp: Stamp, change: Partial<Stamp>): Stamp {
	const next = { ...stamp, ...change };
	const within = (value: number, low: number, high: number) =>
		Math.round(Math.min(high, Math.max(low, value)));
	return {
		...next,
		x: within(next.x, 0, SHEET),
		y: within(next.y, 0, SHEET),
		size: within(next.size, SMALLEST, LARGEST),
		turn: Math.round(next.turn) % 360,
	};
}

/** What the fingers do to a sticker: its state when they came, and where. */
interface Grip {
	index: number;
	from: Stamp;
	at: Map<number, [x: number, y: number]>;
	start: Map<number, [x: number, y: number]>;
}

/**
 * The square sheet that a visitor draws on. The pen follows the pressure of a
 * real pen, or the speed of a finger or a mouse. The eraser takes whole lines,
 * and the ready-made stickers can be moved, sized and turned. A pen moves only the
 * one in hand, and draws everywhere else.
 */
export function Sheet({
	items,
	onItems,
	onFull,
	tool,
	pen,
	color,
	selected,
	onSelect,
	label,
	children,
}: {
	items: Item[];
	onItems: (items: Item[]) => void;
	onFull: () => void;
	tool: Tool;
	pen: number;
	color: Color;
	/** The place in `items` of the sticker in hand. */
	selected?: number;
	onSelect?: (index?: number) => void;
	label: string;
	/** A hint, shown while the sheet is empty. */
	children?: ReactNode;
}) {
	const t = useTranslations("board");
	const { soundEnabled } = useSoundPreferences();
	const isDark = useIsDark();
	const canvas = useRef<HTMLCanvasElement>(null);
	const kept = useRef<{
		canvas?: HTMLCanvasElement;
		items: Item[];
		isDark?: boolean;
	}>({ items: [] });
	const live = useRef<{
		id: number;
		points: Point[];
		time: number;
		pressure: number;
	}>(undefined);
	const grip = useRef<Grip>(undefined);
	const hasPen = useRef(false);
	const frame = useRef(0);
	/** What is seen while something is rubbed out or moved, before it counts. */
	const [passing, setPassing] = useState<Item[]>();
	const passingNow = useRef<Item[]>(undefined);
	const pass = (next?: Item[]) => {
		passingNow.current = next;
		setPassing(next);
	};
	const [isDrawing, setIsDrawing] = useState(false);
	const shown = passing ?? items;
	const stamp =
		tool !== "eraser" && selected !== undefined ? shown[selected] : undefined;

	const lineNow = useCallback(
		(points: Point[]): Line => ({ pen, color, points: packPoints(points) }),
		[pen, color],
	);

	const draw = useCallback(() => {
		const target = canvas.current;
		const g = target?.getContext("2d");
		if (!target || !g) return;
		const ratio = Math.min(3, window.devicePixelRatio || 1);
		const width = Math.round(target.clientWidth * ratio);
		if (!width) return;
		const last = kept.current;
		last.canvas ??= document.createElement("canvas");
		const paper = last.canvas.getContext("2d");
		if (!paper) return;

		// A finished line is added to the picture of the others.
		const isSame =
			target.width === width &&
			last.canvas.width === width &&
			last.isDark === isDark;
		last.isDark = isDark;
		const isNext =
			isSame &&
			shown.length === last.items.length + 1 &&
			last.items.every((item, i) => item === shown[i]);
		if (!isSame) {
			target.width = target.height = width;
			last.canvas.width = last.canvas.height = width;
		}
		if (isNext || !isSame || last.items !== shown) {
			paper.setTransform(width, 0, 0, width, 0, 0);
			if (!isNext) paper.clearRect(0, 0, 1, 1);
			for (const item of isNext ? shown.slice(-1) : shown)
				paint(paper, strokesOf(item), isDark);
			last.items = shown;
		}
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, width, width);
		g.drawImage(last.canvas, 0, 0);
		if (live.current) {
			g.setTransform(width, 0, 0, width, 0, 0);
			paint(g, strokesOf(lineNow(live.current.points)), isDark);
		}
	}, [shown, lineNow, isDark]);

	const drawSoon = useCallback(() => {
		cancelAnimationFrame(frame.current);
		frame.current = requestAnimationFrame(draw);
	}, [draw]);

	useEffect(() => {
		draw();
		const target = canvas.current;
		if (!target) return;
		const observer = new ResizeObserver(drawSoon);
		observer.observe(target);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame.current);
		};
	}, [draw, drawSoon]);

	// A press brought the sheet here, so the sound may start.
	useEffect(() => {
		if (soundEnabled) readyPen();
		return liftPen;
	}, [soundEnabled]);

	/**
	 * An iPad reads the strokes of an Apple Pencil as handwriting. It keeps them from
	 * the sheet, and puts the cursor into the nearest field to write there. Only
	 * a touch that is refused is left alone. The pointer events still come.
	 */
	useEffect(() => {
		const target = canvas.current?.parentElement;
		if (!target) return;
		const listeners = new AbortController();
		const refuse = (event: TouchEvent) => {
			const isPressed = (event.target as Element).closest(
				".cv-board-sheet-off",
			);
			if (event.cancelable && !isPressed) event.preventDefault();
		};
		for (const name of ["touchstart", "touchmove", "touchend"] as const)
			target.addEventListener(name, refuse, {
				passive: false,
				signal: listeners.signal,
			});
		return () => listeners.abort();
	}, []);

	const placeOf = (event: { clientX: number; clientY: number }) => {
		const box = canvas.current?.getBoundingClientRect() ?? new DOMRect();
		return [
			((event.clientX - box.left) / box.width) * SHEET,
			((event.clientY - box.top) / box.height) * SHEET,
		] as const;
	};

	const addPoint = (event: PointerEvent) => {
		const line = live.current;
		if (!line) return;
		const [x, y] = placeOf(event);
		const last = line.points.at(-1);
		const way = last ? Math.hypot(x - last[0], y - last[1]) : 0;
		if (last && way < NEAR) return;
		const speed = way / Math.max(1, event.timeStamp - line.time);
		// A fast finger or mouse leaves a thinner line, like a real marker.
		const wanted =
			event.pointerType === "pen"
				? event.pressure
				: Math.max(0.1, 0.75 - 0.16 * speed);
		line.pressure += (wanted - line.pressure) * (last ? 0.35 : 1);
		line.time = event.timeStamp;
		line.points.push([x, y, line.pressure]);
		if (soundEnabled) movePen(speed, line.pressure);
	};

	const rub = (event: { clientX: number; clientY: number }) => {
		const [x, y] = placeOf(event).map((value) => value / SHEET);
		const now = passingNow.current ?? items;
		const left = now.filter((item) =>
			strokesOf(item).every(({ line }) =>
				line.every(
					(place) =>
						Math.hypot(place.x - x, place.y - y) >
						ERASER / SHEET + place.width / 2,
				),
			),
		);
		if (left.length === now.length) return;
		knock(6);
		pass(left);
	};

	/** One finger moves the sticker. Two also turn it and change its size. */
	const follow = () => {
		const hand = grip.current;
		if (!hand) return;
		const ids = [...hand.at.keys()].slice(0, 2);
		const middle = (places: Grip["at"]) => {
			const all = ids.map((id) => places.get(id) ?? [0, 0]);
			return [0, 1].map(
				(k) => all.reduce((sum, place) => sum + place[k], 0) / all.length,
			);
		};
		const between = (places: Grip["at"]) => {
			const [a, b] = ids.map((id) => places.get(id) ?? [0, 0]);
			return {
				far: Math.hypot(b[0] - a[0], b[1] - a[1]),
				angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
			};
		};
		const [from, to] = [middle(hand.start), middle(hand.at)];
		const change: Partial<Stamp> = {
			x: hand.from.x + to[0] - from[0],
			y: hand.from.y + to[1] - from[1],
		};
		if (ids.length === 2) {
			const [before, now] = [between(hand.start), between(hand.at)];
			change.size = (hand.from.size * now.far) / Math.max(20, before.far);
			change.turn = hand.from.turn + now.angle - before.angle;
		}
		const next = placed(hand.from, change);
		pass(items.map((item, i) => (i === hand.index ? next : item)));
	};

	const settle = () => {
		if (passingNow.current) onItems(passingNow.current);
		pass(undefined);
	};

	/** A finger came or went: go on from here. */
	const regrip = (hand: Grip) => {
		hand.start = new Map(hand.at);
		hand.from = (passingNow.current ?? items)[hand.index] as Stamp;
	};

	const down = (event: ReactPointerEvent<HTMLCanvasElement>) => {
		if (event.button > 0) return;
		if (event.pointerType === "pen") hasPen.current = true;
		// A refused touch takes no focus either, so an open keyboard would stay.
		const field = document.activeElement;
		if (field instanceof HTMLElement && field.matches("input, textarea"))
			field.blur();
		const [x, y] = placeOf(event);
		const inHand =
			stamp && isStamp(stamp) && holds(stamp, x, y) ? selected : undefined;
		if (tool === "stamps" || grip.current || inHand !== undefined) {
			const hand = grip.current;
			if (hand) {
				hand.at.set(event.pointerId, [x, y]);
				regrip(hand);
			} else {
				const found =
					inHand ??
					items.findLastIndex((item) => isStamp(item) && holds(item, x, y));
				onSelect?.(found < 0 ? undefined : found);
				if (found < 0) return;
				grip.current = {
					index: found,
					from: items[found] as Stamp,
					at: new Map([[event.pointerId, [x, y]]]),
					start: new Map([[event.pointerId, [x, y]]]),
				};
				knock();
			}
			event.currentTarget.setPointerCapture(event.pointerId);
			return;
		}
		// The palm rests on the sheet once a pen has been used.
		if (live.current || (hasPen.current && event.pointerType === "touch"))
			return;
		onSelect?.(undefined);
		event.currentTarget.setPointerCapture(event.pointerId);
		live.current = {
			id: event.pointerId,
			points: [],
			time: event.timeStamp,
			pressure: 0.5,
		};
		setIsDrawing(true);
		if (tool === "eraser") rub(event);
		else {
			if (soundEnabled)
				landPen(event.pointerType === "pen" ? event.pressure : 0.4);
			addPoint(event.nativeEvent);
			drawSoon();
		}
	};

	const move = (event: ReactPointerEvent<HTMLCanvasElement>) => {
		if (grip.current?.at.has(event.pointerId)) {
			const [x, y] = placeOf(event);
			grip.current.at.set(event.pointerId, [x, y]);
			follow();
			return;
		}
		if (live.current?.id !== event.pointerId) return;
		const all = event.nativeEvent.getCoalescedEvents?.() ?? [];
		for (const one of all.length ? all : [event.nativeEvent]) {
			if (tool === "eraser") rub(one);
			else addPoint(one);
		}
		if (tool === "pen") drawSoon();
	};

	const up = (event: ReactPointerEvent<HTMLCanvasElement>) => {
		const hand = grip.current;
		if (hand?.at.delete(event.pointerId)) {
			if (hand.at.size) {
				regrip(hand);
			} else {
				grip.current = undefined;
				settle();
			}
			return;
		}
		const line = live.current;
		if (line?.id !== event.pointerId) return;
		live.current = undefined;
		setIsDrawing(false);
		liftPen();
		if (tool === "eraser") {
			settle();
			return;
		}
		const next = [...items, lineNow(line.points)];
		if (isFull(next)) {
			drawSoon();
			onFull();
		} else onItems(next);
	};

	const change = (next: Partial<Stamp>) => {
		if (!stamp || !isStamp(stamp)) return;
		onItems(
			items.map((item, i) => (i === selected ? placed(stamp, next) : item)),
		);
	};

	const takeOff = () => {
		onItems(items.filter((_, i) => i !== selected));
		onSelect?.(undefined);
		knock([6, 30, 6]);
	};

	const onKeys = (event: KeyboardEvent) => {
		if (!stamp || !isStamp(stamp)) return;
		const { x, y, size, turn } = stamp;
		const step = event.shiftKey ? 60 : 20;
		const next: Record<string, Partial<Stamp>> = {
			ArrowLeft: { x: x - step },
			ArrowRight: { x: x + step },
			ArrowUp: { y: y - step },
			ArrowDown: { y: y + step },
			"+": { size: size * 1.1 },
			"=": { size: size * 1.1 },
			"-": { size: size / 1.1 },
			"[": { turn: turn - 6 },
			"]": { turn: turn + 6 },
		};
		if (next[event.key]) change(next[event.key]);
		else if (event.key === "Delete" || event.key === "Backspace") takeOff();
		else return;
		event.preventDefault();
	};

	/** The corner that turns the sticker and changes its size. */
	const pull = (event: ReactPointerEvent<HTMLElement>) => {
		if (!stamp || !isStamp(stamp) || event.button > 0) return;
		const from = stamp;
		const target = event.currentTarget;
		const [x0, y0] = placeOf(event);
		target.setPointerCapture(event.pointerId);
		let next = from;
		const drag = (moved: PointerEvent) => {
			const [x, y] = placeOf(moved);
			const angle = (px: number, py: number) =>
				(Math.atan2(py - from.y, px - from.x) * 180) / Math.PI;
			next = placed(from, {
				size:
					(from.size * Math.hypot(x - from.x, y - from.y)) /
					Math.hypot(x0 - from.x, y0 - from.y),
				turn: from.turn + angle(x, y) - angle(x0, y0),
			});
			pass(items.map((item, i) => (i === selected ? next : item)));
		};
		const end = () => {
			target.removeEventListener("pointermove", drag);
			target.removeEventListener("lostpointercapture", end);
			settle();
		};
		target.addEventListener("pointermove", drag);
		target.addEventListener("lostpointercapture", end);
	};

	/** The preview makes room for the pen. */
	const clear = (event: ReactPointerEvent<HTMLElement>) => {
		const [x, y] = placeOf(event);
		event.currentTarget.toggleAttribute(
			"data-near-preview",
			x > 0.62 * SHEET && y < 0.4 * SHEET,
		);
	};

	return (
		<div
			className="cv-board-sheet"
			data-tool={tool}
			onPointerDownCapture={clear}
			onPointerMoveCapture={clear}
			onPointerLeave={(event) =>
				event.currentTarget.removeAttribute("data-near-preview")
			}
		>
			<canvas
				ref={canvas}
				role="img"
				aria-label={label}
				data-pen={PENS[pen]}
				onPointerDown={down}
				onPointerMove={move}
				onPointerUp={up}
				onPointerCancel={up}
				onContextMenu={(event) => event.preventDefault()}
			/>
			<StickerPreview items={shown} />
			{!items.length && !isDrawing ? (
				<div className="cv-board-sheet-hint" aria-hidden="true">
					{children}
				</div>
			) : null}
			{stamp && isStamp(stamp) ? (
				<div
					className="cv-board-sheet-stamp"
					style={{
						left: `${stamp.x / 10}%`,
						top: `${stamp.y / 10}%`,
						width: `${stamp.size / 10}%`,
						rotate: `${stamp.turn}deg`,
					}}
				>
					<button
						type="button"
						className="cv-board-sheet-off"
						style={{ rotate: `${-stamp.turn}deg` }}
						aria-label={t("takeOff")}
						onClick={takeOff}
					>
						<Icon icon="mingcute:close-line" />
					</button>
					<button
						type="button"
						className="cv-board-sheet-pull"
						aria-label={t("move")}
						data-sound-ignore
						onPointerDown={pull}
						onKeyDown={onKeys}
					>
						<Icon icon="mingcute:rotate-to-horizontal-line" />
					</button>
				</div>
			) : null}
		</div>
	);
}
