"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

const TAP_DURATION_MS = 1600;

/**
 * The end mark of the page: Fluent Emoji's pleading face, printed in ink dots.
 * Pointing at it shows the colours, and pressing it goes back to the top.
 */
export function PleadingMark() {
	const t = useTranslations("full");
	const [isTapped, setIsTapped] = useState(false);
	const timeout = useRef<number | undefined>(undefined);

	useEffect(() => () => window.clearTimeout(timeout.current), []);

	return (
		<button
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
				const still = window.matchMedia("(prefers-reduced-motion: reduce)");
				window.scrollTo({
					top: 0,
					behavior: still.matches ? "auto" : "smooth",
				});
			}}
		>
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
