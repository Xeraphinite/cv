"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

const LETTERS = [
	"#..# ### #...# #",
	"##.# #.. #...# #",
	"#.## ##. #.#.# #",
	"#..# #.. #.#.# .",
	"#..# ### .#.#. #",
];
const [WIDTH, HEIGHT] = [22, 9];
const SHINE_MS = 3600;

/** A burst with the word cut out, one square per dot. Its spikes take turns. */
function burst(turn: 0 | 1) {
	let path = "";
	for (let y = 0; y < HEIGHT; y++) {
		for (let x = 0; x < WIDTH; x++) {
			const onEdge = y === 0 || y === HEIGHT - 1;
			const onSide = x === 0 || x === WIDTH - 1;
			// Two dots stand out and two stay in, all the way round.
			const spike = onEdge
				? !onSide && (x + turn * 2) % 4 < 2
				: !onSide || (y + turn * 2) % 4 < 2;
			const letter = LETTERS[y - 2]?.[x - 3] === "#";
			if (spike && !letter) path += `M${x} ${y}h1v1h-1z`;
		}
	}
	return path;
}

const bursts = [burst(0), burst(1)];

/**
 * `<New />` after a name in a text: the mark of a new song in an arcade. It is
 * ink at rest and takes the colours of the cabinet for a moment when seen.
 */
export function New() {
	const t = useTranslations("common");
	const mark = useRef<HTMLSpanElement>(null);
	const [shining, setShining] = useState(false);

	// It shines when it comes into view, and again when it is touched.
	useEffect(() => {
		if (!mark.current) return;
		const observer = new IntersectionObserver(
			([entry]) => entry.isIntersecting && setShining(true),
			{ threshold: 1, rootMargin: "0px 0px -15% 0px" },
		);
		observer.observe(mark.current);
		return () => observer.disconnect();
	}, []);
	useEffect(() => {
		if (!shining) return;
		const timeout = window.setTimeout(() => setShining(false), SHINE_MS);
		return () => window.clearTimeout(timeout);
	}, [shining]);

	return (
		<span
			ref={mark}
			className="cv-new"
			data-shining={shining || undefined}
			onPointerEnter={() => setShining(true)}
		>
			<svg
				viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
				shapeRendering="crispEdges"
				fill="currentColor"
				aria-hidden="true"
			>
				{bursts.map((path) => (
					<path key={path} d={path} />
				))}
			</svg>
			<span className="sr-only">{t("new")}</span>
		</span>
	);
}
