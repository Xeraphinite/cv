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
import previews from "@/lib/site-previews.json";
import { playSoftly } from "@/lib/sound";
import type { PublicationItem } from "@/lib/types/cv";
import { PaperText, venueOf } from "./paper-text";

// Pictures of the real pages, by scripts/build-previews.mjs.
const sitePreviews = new Map(previews.map((site) => [site.url, site]));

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
				publications.flatMap((item) => [
					...(item.url ? [[item.url, item] as const] : []),
					...(item.doi ? [[`https://doi.org/${item.doi}`, item] as const] : []),
				]),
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
				openDelay={200}
				onTap={() => {
					playSoftly("page");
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
 * Wraps a link in a card for where it leads: the paper, or a picture of the site
 * with its name. A site without a picture still shows its name.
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
	const site = sitePreviews.get(href ?? "");

	if (paper && href) {
		return (
			<PaperLink paper={paper} href={href}>
				{children}
			</PaperLink>
		);
	}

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
	// The title of the lab is a message. The others keep the name they have.
	const picture = site && `/images/previews/${site.name}.webp`;
	const name =
		site?.title === "content.lab" ? t("content.lab") : site?.title || title;

	return (
		<HoverCard openDelay={200}>
			<HoverCardTrigger
				asChild
				onPointerEnter={() => {
					if (picture) new window.Image().src = picture;
				}}
			>
				{children}
			</HoverCardTrigger>
			<HoverCardContent
				side="bottom"
				align="start"
				sideOffset={8}
				collisionPadding={16}
				className="cv-hover-card"
				link={{ href, external: true }}
			>
				{picture ? (
					<Image
						className="cv-hover-card-picture"
						src={picture}
						alt=""
						width={640}
						height={360}
						unoptimized
					/>
				) : null}
				<CardCaption title={name || host} detail={name ? host : undefined} />
			</HoverCardContent>
		</HoverCard>
	);
}
