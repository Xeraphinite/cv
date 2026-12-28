"use client";

import { useLocale, useTranslations } from "next-intl";
import { type CSSProperties, useCallback, useEffect, useRef } from "react";
import {
	boundsOf,
	cutPaper,
	paint,
	paintPart,
	type Stroke,
	strokesOf,
} from "@/lib/board/draw";
import type { Post } from "@/lib/board/post";

/** How far the white paper goes around a drawing. */
const EDGE = 7;
/** A small doodle is not blown up to the whole width. */
const LEAST = 0.5;
const TALLEST = 1.2;

/** Everybody puts a piece on the wall a little differently. */
const turnOf = (id: number, most: number) =>
	(((Math.abs(id) * 37) % 11) / 5 - 1) * most;

/** A drawing cut out of white paper. Pointing at it draws it again. */
function Sticker({ post, label }: { post: Post; label: string }) {
	const button = useRef<HTMLButtonElement>(null);
	const paper = useRef<HTMLCanvasElement>(null);
	const ink = useRef<HTMLCanvasElement>(null);
	const frame = useRef(0);
	const drawing = useRef<{ strokes: Stroke[]; place: () => void }>(undefined);

	useEffect(() => {
		const holder = button.current?.parentElement;
		if (!holder) return;
		const strokes = post.items.flatMap(strokesOf);
		const bounds = boundsOf(strokes);
		let width = 0;
		const observer = new ResizeObserver(() => {
			if (holder.clientWidth === width) return;
			width = holder.clientWidth;
			const surfaces = [paper.current, ink.current];
			if (!width || !surfaces[0] || !surfaces[1]) return;
			const ratio = Math.min(3, window.devicePixelRatio || 1);
			const room = width - 2 * EDGE;
			const scale = Math.min(
				room / Math.max(LEAST, bounds.width),
				(room * TALLEST) / Math.max(LEAST, bounds.height),
			);
			const size = [bounds.width, bounds.height].map(
				(length) => length * scale + 2 * EDGE,
			);
			for (const surface of surfaces) {
				if (!surface) continue;
				surface.width = Math.ceil(size[0] * ratio);
				surface.height = Math.ceil(size[1] * ratio);
				surface.style.width = `${size[0]}px`;
				surface.style.height = `${size[1]}px`;
			}
			const [left, top] = [
				bounds.left - EDGE / scale,
				bounds.top - EDGE / scale,
			];
			cutPaper(
				surfaces[0],
				strokes,
				{ left, top, scale: scale * ratio, edge: (EDGE - 1) * ratio },
				getComputedStyle(surfaces[0]).color,
			);
			const g = surfaces[1].getContext("2d");
			if (!g) return;
			const k = scale * ratio;
			drawing.current = {
				strokes,
				place: () => {
					g.setTransform(1, 0, 0, 1, 0, 0);
					g.clearRect(0, 0, g.canvas.width, g.canvas.height);
					g.setTransform(k, 0, 0, k, -left * k, -top * k);
				},
			};
			drawing.current.place();
			paint(g, strokes);
		});
		observer.observe(holder);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame.current);
		};
	}, [post]);

	const again = useCallback(() => {
		const g = ink.current?.getContext("2d");
		if (!g || !drawing.current) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		cancelAnimationFrame(frame.current);
		const { strokes, place } = drawing.current;
		const length = strokes.reduce((sum, { line }) => sum + line.length, 0);
		const lasts = Math.min(2600, Math.max(700, length * 3));
		const start = performance.now();
		const step = (now: number) => {
			const share = Math.max(0, now - start) / lasts;
			place();
			paintPart(g, strokes, Math.min(1, share));
			if (share < 1) frame.current = requestAnimationFrame(step);
		};
		frame.current = requestAnimationFrame(step);
	}, []);

	return (
		<button
			ref={button}
			type="button"
			className="cv-sticker"
			aria-label={label}
			data-sound="page"
			onPointerEnter={(event) => event.pointerType === "mouse" && again()}
			onClick={again}
		>
			<canvas ref={paper} />
			<canvas ref={ink} />
		</button>
	);
}

/** A character of Chinese or Japanese is as wide as two letters. */
export const lengthOf = (text: string) =>
	[...text].reduce(
		(sum, char) => sum + (char > "\u2e80" ? 2 : char === "\n" ? 16 : 1),
		0,
	);

/** Few words are written large, as on real notes. */
function sizeOf(text: string) {
	const length = lengthOf(text);
	if (length <= 16) return "large";
	if (length <= 44) return "medium";
	return length <= 84 ? "small" : undefined;
}

/** The paper of a note, whose shadow follows the turned corner, and its tape. */
export const StickyPaper = ({ askew }: { askew?: number }) => (
	<>
		<span className="cv-sticky-paper" aria-hidden="true">
			<span />
		</span>
		<span
			className="cv-tape"
			style={{ "--askew": askew && `${askew}deg` } as CSSProperties}
			aria-hidden="true"
		/>
	</>
);

/** The papers of the notes, from white to a light grey. */
const PAPERS = 3;

/** A sticky note with a few words, or a sticker. */
export function Piece({ post, status }: { post: Post; status?: string }) {
	const t = useTranslations("board");
	const locale = useLocale();
	const date = new Date(post.at);
	const isThisYear = date.getFullYear() === new Date().getFullYear();
	const name = post.name || t("nameless");
	const isNote = post.kind === "note";

	return (
		<figure
			className={isNote ? "cv-slip cv-sticky" : "cv-sticker-piece"}
			data-paper={isNote ? Math.abs(post.id * 5) % PAPERS : undefined}
			data-size={isNote ? sizeOf(post.text) : undefined}
			style={{ rotate: `${turnOf(post.id, isNote ? 1.5 : 4)}deg` }}
		>
			{isNote ? (
				<>
					<StickyPaper askew={turnOf(post.id * 7 + 3, 3.5)} />
					<blockquote>{post.text}</blockquote>
				</>
			) : (
				<Sticker post={post} label={t("stickerBy", { name })} />
			)}
			<figcaption>
				<span>{name}</span>
				{status ? (
					<span>{status}</span>
				) : (
					<time dateTime={date.toISOString()}>
						{new Intl.DateTimeFormat(locale, {
							year: isThisYear ? undefined : "numeric",
							month: "short",
							day: "numeric",
						}).format(date)}
					</time>
				)}
			</figcaption>
		</figure>
	);
}
