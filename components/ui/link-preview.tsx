"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import { CardCaption } from "@/components/ui/card-caption";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { TapCard } from "@/components/ui/tap-card";
import {
	getEmailFromMailtoHref,
	toObfuscatedMailtoHref,
} from "@/lib/email-obfuscation";
import type { PublicationItem } from "@/lib/types/cv";
import { cn } from "@/lib/utils";

// Snapshots of real pages. Retake them when the site changes.
const sitePreviews = new Map([
	[
		"https://www-lmd.ist.hokudai.ac.jp/",
		{ title: "content.lab", image: "/images/previews/lmd.webp" },
	],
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
	// "Full name (ABBR 2026)" gives the short name first.
	const [, venue, shortVenue] =
		paper.publishedIn.match(/^(.+) \((.+)\)$/) ?? [];

	return (
		<>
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
			</article>
			<CardCaption
				title={shortVenue ?? paper.publishedIn}
				detail={venue ?? (paper.url ? new URL(paper.url).hostname : undefined)}
			/>
		</>
	);
}

/**
 * Wraps a link and previews its destination when a real preview exists.
 * Without one, a tap still says where the link leads before it goes there.
 */
export function LinkPreview({
	href,
	title,
	children,
}: {
	href?: string;
	/** Names the destination. Its host does if this is missing. */
	title?: string;
	children: ReactNode;
}) {
	const t = useTranslations();
	const paper = useContext(PublicationsContext).get(href ?? "");
	const snapshot = sitePreviews.get(href ?? "");

	if (!paper && !snapshot) {
		const email = getEmailFromMailtoHref(href ?? "");
		if (email) {
			return (
				<TapCard
					link={{ href: toObfuscatedMailtoHref(email) }}
					card={<CardCaption title={t("tooltips.hero.email")} detail={email} />}
				>
					{children}
				</TapCard>
			);
		}
		if (!href || !/^https?:/.test(href)) return children;
		const host = new URL(href).hostname.replace(/^www\./, "");
		return (
			<TapCard
				link={{ href, external: true }}
				card={
					<CardCaption
						title={title || host}
						detail={title ? host : undefined}
					/>
				}
			>
				{children}
			</TapCard>
		);
	}

	return (
		<HoverCard openDelay={250} closeDelay={120}>
			<HoverCardTrigger asChild>{children}</HoverCardTrigger>
			<HoverCardContent
				side="bottom"
				align="start"
				sideOffset={8}
				collisionPadding={16}
				className={cn("cv-hover-card", paper && "cv-hover-card-wide")}
				link={href ? { href, external: true } : undefined}
			>
				{paper ? (
					<PaperPreview paper={paper} />
				) : snapshot ? (
					<>
						<Image
							className="cv-hover-card-picture"
							src={snapshot.image}
							alt=""
							width={640}
							height={360}
							sizes="288px"
						/>
						<CardCaption
							title={t(snapshot.title)}
							detail={new URL(href ?? "").hostname}
						/>
					</>
				) : null}
			</HoverCardContent>
		</HoverCard>
	);
}
