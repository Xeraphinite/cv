"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Silent } from "@/components/layout/reading-text";
import type { Model } from "@/lib/dot-model/mount";

/** 完, おわり and fin. in ChillHuoKai (OFL), printed in dots like the face. */
const wordWidths: Record<string, number> = { zh: 28, ja: 76, en: 45 };
/** The same end in letters, for Safari's Reader, which leaves out buttons. */
const words: Record<string, string> = { zh: "完", ja: "おわり", en: "fin." };
const TAP_DURATION_MS = 1600;
/** How long the ball rolls before the page follows it. */
const HEAD_START_MS = 550;

/**
 * The end mark of the page: Fluent Emoji's pleading face, printed in ink dots.
 * Beside the sidebar it signs the page like a letter, after the word for "the end".
 * Pointing at it shows the colours and a note that it goes back to the top. In
 * one column the face is a ball that rolls.
 */
export function PleadingMark() {
	const t = useTranslations("full");
	const locale = useLocale();
	const word = locale in wordWidths ? locale : "en";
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
		<>
			<p className="absolute">
				<Silent>{`${words[word]} \u{1F97A}`}</Silent>
			</p>
			<button
				ref={button}
				type="button"
				className="cv-pleading"
				aria-label={t("top")}
				data-active={isTapped || undefined}
				data-sound="droplet"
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
							window.scrollTo({
								top: 0,
								behavior: isStill ? "auto" : "smooth",
							}),
						isBall && !isStill ? HEAD_START_MS : 0,
					);
				}}
			>
				<canvas ref={canvas} aria-hidden="true" />
				<span className="cv-pleading-top cv-locale-sans" aria-hidden="true">
					{t("top")}
				</span>
				<span
					className="cv-pleading-word"
					style={{
						width: wordWidths[word],
						backgroundImage: `url("/images/end-${word}.png")`,
					}}
				/>
				{/* biome-ignore lint/performance/noImgElement: a 1-bit picture must not be resampled. */}
				<img src="/images/pleading-dots.png" alt="" width={30} height={30} />
				{/* biome-ignore lint/performance/noImgElement: it is already at its final size. */}
				<img
					src="/images/pleading-color.webp"
					alt=""
					width={30}
					height={30}
					loading="lazy"
				/>
			</button>
		</>
	);
}
