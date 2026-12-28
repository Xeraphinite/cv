"use client";

import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { SectionTitle } from "@/components/ui/section-title";
import type { WallPage } from "./wall";

const loadWall = () => import("./wall");
const Wall = dynamic(loadWall, { ssr: false });

/** `?board=try` shows a wall that keeps nothing, before there is a database. */
const TRIAL = "try";

/**
 * The end of the home page, where visitors leave notes and stickers. Nothing of
 * it is loaded before the reader comes near, and it stays away when the server
 * has no database. Safari's Reader leaves out what is called `comments`.
 */
export function MessageWall() {
	const t = useTranslations("board");
	const start = useRef<HTMLSpanElement>(null);
	const [page, setPage] = useState<WallPage & { isTrial: boolean }>();

	useEffect(() => {
		const target = start.current;
		if (!target) return;
		const isTrial =
			new URLSearchParams(window.location.search).get("board") === TRIAL;
		const near = new IntersectionObserver(
			async (entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				near.disconnect();
				if (isTrial) {
					setPage({ posts: [], more: false, isTrial });
					return;
				}
				try {
					const response = await fetch("/api/board");
					const answer = await response.json();
					if (answer.open) setPage({ ...answer, isTrial });
				} catch {
					// The page is complete without the wall.
				}
			},
			{ rootMargin: "1200px" },
		);
		near.observe(target);
		return () => near.disconnect();
	}, []);

	if (!page) return <span ref={start} className="absolute" />;

	return (
		<section id="comments" className="comments cv-section">
			<SectionTitle icon="wall">{t("title")}</SectionTitle>
			<p className="cv-wall-lead">{t("lead")}</p>
			<Wall first={page} isTrial={page.isTrial} />
		</section>
	);
}
