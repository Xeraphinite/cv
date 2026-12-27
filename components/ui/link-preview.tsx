"use client";

import Image from "next/image";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Icon } from "@/components/ui/icon";
import type { PublicationItem } from "@/lib/types/cv";

// Snapshots of real pages. Retake them when the site changes.
const sitePreviews = new Map([
	["https://www-lmd.ist.hokudai.ac.jp/", "/images/previews/lmd.webp"],
]);

const PublicationsContext = createContext<Map<string, PublicationItem>>(
	new Map(),
);

export function LinkPreviewProvider({
	publications,
	children,
}: {
	publications: PublicationItem[];
	children: ReactNode;
}) {
	const byUrl = useMemo(
		() =>
			new Map(
				publications.flatMap((item) => (item.url ? [[item.url, item]] : [])),
			),
		[publications],
	);

	return (
		<PublicationsContext.Provider value={byUrl}>
			{children}
		</PublicationsContext.Provider>
	);
}

/** Set like the first page of the paper. Without an abstract, show its figure. */
function PaperPreview({ paper }: { paper: PublicationItem }) {
	return (
		<article className="cv-paper-preview font-en-serif" lang="en">
			<p className="cv-paper-preview-title">{paper.title}</p>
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
			<PreviewFooter label={paper.publishedIn} />
		</article>
	);
}

function PreviewFooter({ label }: { label: string }) {
	return (
		<p className="cv-link-preview-footnote">
			<span>{label}</span>
			<Icon
				icon="mingcute:arrow-right-up-fill"
				className="h-4 w-4 shrink-0"
				aria-hidden="true"
			/>
		</p>
	);
}

/** Wraps a link and previews its destination when a real preview exists. */
export function LinkPreview({
	href,
	children,
}: {
	href?: string;
	children: ReactNode;
}) {
	const paper = useContext(PublicationsContext).get(href ?? "");
	const snapshot = sitePreviews.get(href ?? "");

	if (!paper && !snapshot) return children;

	return (
		<HoverCard openDelay={250} closeDelay={120}>
			<HoverCardTrigger asChild>{children}</HoverCardTrigger>
			<HoverCardContent
				side="bottom"
				align="start"
				sideOffset={8}
				collisionPadding={16}
				className="cv-link-preview"
				link={href ? { href, external: true } : undefined}
			>
				{paper ? (
					<PaperPreview paper={paper} />
				) : snapshot ? (
					<div className="cv-site-preview">
						<Image
							src={snapshot}
							alt=""
							width={640}
							height={360}
							sizes="288px"
						/>
						<PreviewFooter label={new URL(href ?? "").hostname} />
					</div>
				) : null}
			</HoverCardContent>
		</HoverCard>
	);
}
