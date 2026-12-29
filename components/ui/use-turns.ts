import {
	type PointerEvent,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

/** The next one still opens at once this long after the last one closed. */
const WARM_MS = 400;
/** Enough to cross a name on the way to another one without opening it. */
const CROSSING_MS = 70;

/** Takes away the one that is open, or that is just fading out. */
let takeLast: (() => void) | undefined;
let isOpen = false;
let closedAt = Number.NEGATIVE_INFINITY;

const isWarm = () => isOpen || performance.now() - closedAt < WARM_MS;

/**
 * Cards and tooltips take turns. The first one waits a little. While it is open,
 * the next name opens its own almost at once, and the last one goes in the same
 * frame, so two never lie on top of each other.
 */
export function useTurns(
	open: boolean,
	setOpen: (open: boolean) => void,
	canOpen = true,
) {
	const timer = useRef<number | undefined>(undefined);
	const change = useRef(setOpen);
	const [isNext, setIsNext] = useState(false);
	const [gaveWay, setGaveWay] = useState(false);

	useLayoutEffect(() => {
		change.current = setOpen;
	});

	const giveWay = useCallback(() => {
		setGaveWay(true);
		change.current(false);
	}, []);

	useLayoutEffect(() => {
		if (!open) return;
		setGaveWay(false);
		if (takeLast !== giveWay) takeLast?.();
		takeLast = giveWay;
		isOpen = true;
		return () => {
			closedAt = performance.now();
			if (takeLast === giveWay) isOpen = false;
		};
	}, [open, giveWay]);

	const stop = () => window.clearTimeout(timer.current);
	useEffect(() => stop, []);

	return {
		/** "in" when it took over from another one, "out" when it gave way to one. */
		turn: [isNext && "in", gaveWay && "out"].filter(Boolean).join(" "),
		onPointerEnter(event: PointerEvent) {
			if (event.pointerType === "touch" || !canOpen || open) return;
			const next = isWarm();
			setIsNext(next);
			if (!next) return;
			stop();
			timer.current = window.setTimeout(
				() => change.current(true),
				CROSSING_MS,
			);
		},
		onPointerLeave: stop,
		onPointerDown: stop,
	};
}

export type Turns = ReturnType<typeof useTurns>;
