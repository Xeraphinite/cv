"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Icon } from "@/components/ui/icon";
import type { SupportedLocale } from "@/lib/config/app-config";
import type { MediaCardData } from "@/lib/media-cards";
import glows from "@/lib/media-glows.generated.json";

const PLACE_SIGNS = {
	appleMusic: "simple-icons:applemusic",
	netflix: "simple-icons:netflix",
	site: "mingcute:world-line",
};

/**
 * An album or a film the way a music app shares a song: the cover on a blur of
 * its own colours. `children` is the link that opens it.
 */
export function MediaCard({
	media,
	children,
}: {
	media: MediaCardData;
	children: ReactNode;
}) {
	const t = useTranslations("media");
	const locale = useLocale() as SupportedLocale;
	const [side, setSide] = useState<"right" | "bottom">("right");

	return (
		<HoverCard
			openDelay={140}
			closeDelay={100}
			onOpenChange={(open) => {
				// Beside the name, the card leaves the model above the text in view.
				if (open) setSide(window.innerWidth < 640 ? "bottom" : "right");
			}}
		>
			<HoverCardTrigger asChild>{children}</HoverCardTrigger>
			<HoverCardContent
				side={side}
				sideOffset={10}
				collisionPadding={16}
				className="cv-hover-card cv-media-card"
				link={{ href: media.href[locale], external: true }}
			>
				<div className="cv-media-card-body cv-locale-sans">
					<div
						className="cv-media-card-glow"
						style={{ backgroundImage: `url("${glows[media.image]}")` }}
					/>
					<Image
						src={`/images/media/${media.image}.webp`}
						alt=""
						width={media.width}
						height={media.height}
						unoptimized
					/>
					<strong>
						{media.title[locale]}
						{media.year ? <span> ({media.year})</span> : null}
					</strong>
					<span>{media.by[locale]}</span>
					<p>
						<Icon icon={PLACE_SIGNS[media.place]} aria-hidden="true" />
						{t(media.place)}
						<Icon icon="mingcute:arrow-right-up-fill" aria-hidden="true" />
					</p>
				</div>
			</HoverCardContent>
		</HoverCard>
	);
}
