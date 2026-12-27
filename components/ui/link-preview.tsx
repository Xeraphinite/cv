"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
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
import { playSoftly } from "@/lib/sound";
import type { PublicationItem } from "@/lib/types/cv";
import { PaperText, venueOf } from "./paper-text";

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

// The sheet and its gestures load on phones only, once the page is quiet.
const loadPaperSheet = () => import("./paper-sheet");
const PaperSheet = dynamic(loadPaperSheet, { ssr: false });

/** A card beside the link with a mouse, and a sheet from below after a tap. */
function PaperLink({
	paper,
	href,
	children,
}: {
	paper: PublicationItem;
	href: string;
	children: ReactNode;
}) {
	const [sheet, setSheet] = useState<"unused" | "open" | "closed">("unused");

	useEffect(() => {
		if (!window.matchMedia("(pointer: coarse)").matches) return;
		const timeout = window.setTimeout(loadPaperSheet, 2000);
		return () => window.clearTimeout(timeout);
	}, []);

	return (
		<>
			<HoverCard
				openDelay={250}
				closeDelay={120}
				onTap={() => {
					playSoftly("page", 0.3);
					setSheet("open");
				}}
			>
				<HoverCardTrigger asChild>{children}</HoverCardTrigger>
				<HoverCardContent
					side="bottom"
					align="start"
					sideOffset={8}
					collisionPadding={16}
					className="cv-hover-card cv-hover-card-wide"
					link={{ href, external: true }}
				>
					<PaperText paper={paper} />
					<CardCaption {...venueOf(paper)} />
				</HoverCardContent>
			</HoverCard>
			{sheet === "unused" ? null : (
				<PaperSheet
					paper={paper}
					open={sheet === "open"}
					onOpenChange={(open) => setSheet(open ? "open" : "closed")}
				/>
			)}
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

	if (paper && href) {
		return (
			<PaperLink paper={paper} href={href}>
				{children}
			</PaperLink>
		);
	}

	if (!snapshot) {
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
				className="cv-hover-card"
				link={href ? { href, external: true } : undefined}
			>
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
			</HoverCardContent>
		</HoverCard>
	);
}
