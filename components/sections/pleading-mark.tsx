"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { Model } from "@/lib/dot-model/mount";

const TAP_DURATION_MS = 1600;
/** How long the ball rolls before the page follows it. */
const HEAD_START_MS = 550;

/**
 * The end mark of the page: Fluent Emoji's pleading face, printed in ink dots.
 * Pointing at it shows the colours, and pressing it goes back to the top. In
 * one column the face is a ball that rolls.
 */
export function PleadingMark() {
	const t = useTranslations("full");
	const [isTapped, setIsTapped] = useState(false);
	const timeout = useRef<number | undefined>(undefined);
	const scroll = useRef<number | undefined>(undefined);
	const button = useRef<HTMLButtonElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);

	useEffect(
		() => () => {
			window.clearTimeout(timeout.current);
			window.clearTimeout(scroll.current);
		},
		[],
	);

	useEffect(() => {
		const handle = button.current;
		const surface = canvas.current;
		if (!handle || !surface) return;
		let ball: Model | undefined;
		let disposed = false;
		// A hidden canvas never intersects, so wide screens load nothing.
		const near = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				near.disconnect();
				void Promise.all([
					import("@/lib/dot-model/plea"),
					import("@/lib/dot-model/mount"),
				]).then(([{ plea }, { mountModel }]) => {
					if (!disposed) ball = mountModel(handle, surface, plea);
				});
			},
			{ rootMargin: "800px" },
		);
		near.observe(surface);
		return () => {
			disposed = true;
			near.disconnect();
			ball?.remove();
		};
	}, []);

	return (
		<button
			ref={button}
			type="button"
			className="cv-pleading"
			aria-label={t("top")}
			data-active={isTapped || undefined}
			onClick={() => {
				window.clearTimeout(timeout.current);
				setIsTapped(true);
				timeout.current = window.setTimeout(
					() => setIsTapped(false),
					TAP_DURATION_MS,
				);
				const isStill = window.matchMedia(
					"(prefers-reduced-motion: reduce)",
				).matches;
				const isBall = Boolean(canvas.current?.clientWidth);
				window.clearTimeout(scroll.current);
				scroll.current = window.setTimeout(
					() =>
						window.scrollTo({ top: 0, behavior: isStill ? "auto" : "smooth" }),
					isBall && !isStill ? HEAD_START_MS : 0,
				);
			}}
		>
			<canvas ref={canvas} aria-hidden="true" />
			{/* biome-ignore lint/performance/noImgElement: a 1-bit picture must not be resampled. */}
			<img src="/images/pleading-dots.png" alt="" width={60} height={60} />
			{/* biome-ignore lint/performance/noImgElement: it is already at its final size. */}
			<img
				src="/images/pleading-color.webp"
				alt=""
				width={60}
				height={60}
				loading="lazy"
			/>
		</button>
	);
}
