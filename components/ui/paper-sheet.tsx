"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Drawer } from "vaul";
import { CardCaption } from "@/components/ui/card-caption";
import { Icon } from "@/components/ui/icon";
import type { PublicationItem } from "@/lib/types/cv";
import { PaperText, venueOf } from "./paper-text";

/**
 * The first page of a paper on a phone. It comes up from below and is pulled
 * down to close, and it says so while there is more to read.
 */
export default function PaperSheet({
	paper,
	open,
	onOpenChange,
}: {
	paper: PublicationItem;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const t = useTranslations("sheet");
	const content = useRef<HTMLDivElement>(null);
	const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
	const [end, setEnd] = useState<HTMLElement | null>(null);
	const [hasMore, setHasMore] = useState(false);
	const { title, detail } = venueOf(paper);

	useEffect(() => {
		if (!scroller || !end) return;
		const observer = new IntersectionObserver(
			([entry]) => setHasMore(!entry.isIntersecting),
			{ root: scroller },
		);
		observer.observe(end);
		return () => observer.disconnect();
	}, [scroller, end]);

	return (
		<Drawer.Root open={open} onOpenChange={onOpenChange}>
			<Drawer.Portal>
				<Drawer.Overlay className="cv-sheet-overlay" />
				<Drawer.Content
					ref={content}
					className="cv-sheet"
					aria-describedby={undefined}
					onOpenAutoFocus={(event) => {
						event.preventDefault();
						content.current?.focus();
					}}
				>
					<div className="cv-sheet-handle" aria-hidden="true" />
					<div className="cv-sheet-body" data-more={hasMore || undefined}>
						<div ref={setScroller} className="cv-sheet-scroller">
							<PaperText paper={paper} Title={Drawer.Title} />
							<span ref={setEnd} className="block h-px" />
						</div>
						<p className="cv-sheet-more cv-locale-sans" aria-hidden="true">
							{t("more")}
							<Icon icon="mingcute:down-line" />
						</p>
					</div>
					<a
						className="cv-sheet-link"
						href={paper.url}
						target="_blank"
						rel="noopener noreferrer"
					>
						<CardCaption title={title} detail={detail} />
					</a>
				</Drawer.Content>
			</Drawer.Portal>
		</Drawer.Root>
	);
}
