import Image from "next/image";
import type { ElementType } from "react";
import type { PublicationItem } from "@/lib/types/cv";

/** "Full name (ABBR 2026)" gives the short name first. */
export function venueOf(paper: PublicationItem) {
	const [, venue, shortVenue] =
		paper.publishedIn.match(/^(.+) \((.+)\)$/) ?? [];
	return {
		title: shortVenue ?? paper.publishedIn,
		detail: venue ?? (paper.url ? new URL(paper.url).hostname : undefined),
	};
}

/** Set like the first page of the paper. Without an abstract, show its figure. */
export function PaperText({
	paper,
	Title = "p",
}: {
	paper: PublicationItem;
	Title?: ElementType;
}) {
	return (
		<article className="cv-paper-preview font-en-serif" lang="en">
			<Title className="cv-paper-preview-title">{paper.title}</Title>
			<p className="cv-paper-preview-authors">{paper.authors.join(", ")}</p>
			{paper.abstract ? (
				<>
					<p className="cv-paper-preview-label">Abstract</p>
					{/* Scrolls only when the window is too short for the whole text. */}
					<p className="cv-paper-preview-abstract">{paper.abstract}</p>
				</>
			) : paper.image ? (
				<Image
					src={paper.image}
					alt={paper.imageAlt || ""}
					width={640}
					height={360}
					sizes="528px"
				/>
			) : null}
		</article>
	);
}
