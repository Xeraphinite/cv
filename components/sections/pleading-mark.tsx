"use client";

import { useLocale } from "next-intl";
import { useEffect, useRef } from "react";
import { Silent } from "@/components/layout/reading-text";
import type { Model } from "@/lib/dot-model/mount";
import { KEPT_IN_READER, LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { Colophon } from "./colophon";

/** 完 and おわり in ChillHuoKai, fin. in Spectral Italic (both OFL), in dots like the face. */
const wordWidths: Record<string, number> = { zh: 28, ja: 76, en: 49 };
/** The same end in letters, for screen readers and Safari's Reader. */
const words: Record<string, string> = { zh: "完", ja: "おわり", en: "fin." };

/**
 * The end mark of the text: Fluent Emoji's pleading face, printed in ink dots.
 * Beside the sidebar it signs the page like a letter, after the word for "the
 * end", and pointing at it shows the colours. In one column the face is a ball
 * that turns under the finger. The colophon stands below it.
 */
export function PleadingMark({ lastUpdated }: { lastUpdated: string }) {
	const locale = useLocale();
	const word = locale in wordWidths ? locale : "en";
	const mark = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const handle = mark.current;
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
					if (!disposed) ball = mountModel(handle, surface, plea, true);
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
		<div className={cn(KEPT_IN_READER, "cv-end")}>
			<p className="absolute">
				<Silent>{`${words[word]} \u{1F97A}`}</Silent>
			</p>
			<div
				ref={mark}
				role="img"
				aria-label={words[word]}
				className={cn(LEFT_OUT_OF_READER, "cv-pleading")}
			>
				<canvas ref={canvas} />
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
			</div>
			<Colophon lastUpdated={lastUpdated} />
		</div>
	);
}
