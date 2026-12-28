"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { paintPart, type Print, printSticker } from "@/lib/board/draw";
import type { Item } from "@/lib/board/post";
import { useIsDark } from "@/lib/use-is-dark";

/** Prints on two canvases whenever the drawing, the room or the theme changes. */
function usePrint(
	items: Item[],
	{ isInPlace, edge }: { isInPlace?: boolean; edge?: number } = {},
) {
	const isDark = useIsDark();
	const holder = useRef<HTMLElement>(null);
	const paper = useRef<HTMLCanvasElement>(null);
	const ink = useRef<HTMLCanvasElement>(null);
	const print = useRef<Print>(undefined);
	const frame = useRef(0);

	useEffect(() => {
		const room = holder.current;
		if (!room) return;
		let width = 0;
		const observer = new ResizeObserver(() => {
			if (room.clientWidth === width || !paper.current || !ink.current) return;
			width = room.clientWidth;
			print.current = printSticker([paper.current, ink.current], items, {
				width,
				isDark,
				isInPlace,
				edge,
			});
		});
		observer.observe(room);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame.current);
		};
	}, [items, isDark, isInPlace, edge]);

	/** Draws it again, line by line. */
	const again = useCallback(() => {
		if (!print.current) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		cancelAnimationFrame(frame.current);
		const { strokes, place } = print.current;
		const length = strokes.reduce((sum, { line }) => sum + line.length, 0);
		const lasts = Math.min(2600, Math.max(700, length * 3));
		const start = performance.now();
		const step = (now: number) => {
			const share = Math.max(0, now - start) / lasts;
			paintPart(place(), strokes, Math.min(1, share), isDark);
			if (share < 1) frame.current = requestAnimationFrame(step);
		};
		frame.current = requestAnimationFrame(step);
	}, [isDark]);

	return { holder, paper, ink, again };
}

const Surfaces = ({
	paper,
	ink,
}: Record<"paper" | "ink", RefObject<HTMLCanvasElement | null>>) => (
	<>
		<canvas ref={paper} />
		<canvas ref={ink} />
	</>
);

/** A drawing cut out of paper. Pointing at it draws it again. */
export function Sticker({ items, label }: { items: Item[]; label: string }) {
	const { holder, paper, ink, again } = usePrint(items);
	return (
		<div ref={holder as RefObject<HTMLDivElement>} className="cv-sticker-room">
			<button
				type="button"
				className="cv-sticker"
				aria-label={label}
				data-sound="page"
				onPointerEnter={(event) => event.pointerType === "mouse" && again()}
				onClick={again}
			>
				<Surfaces paper={paper} ink={ink} />
			</button>
		</div>
	);
}

/** The drawing where it was on the sheet, after the scissors. */
export function CutSticker({ items, label }: { items: Item[]; label: string }) {
	const { holder, paper, ink } = usePrint(items, { isInPlace: true });
	return (
		<div
			ref={holder as RefObject<HTMLDivElement>}
			role="img"
			aria-label={label}
			className="cv-sticker cv-sticker-cut"
		>
			<Surfaces paper={paper} ink={ink} />
		</div>
	);
}

/** What the sheet will be on the wall, small and beside the colours. */
export function StickerPreview({ items }: { items: Item[] }) {
	const { holder, paper, ink } = usePrint(items, { edge: 4 });
	return (
		<div className="cv-studio-preview" aria-hidden="true">
			<div
				ref={holder as RefObject<HTMLDivElement>}
				className="cv-sticker"
				hidden={!items.length}
			>
				<Surfaces paper={paper} ink={ink} />
			</div>
		</div>
	);
}
