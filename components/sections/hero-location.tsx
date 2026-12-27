"use client";

import { CardCaption } from "@/components/ui/card-caption";
import { Icon } from "@/components/ui/icon";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { cn, getFontClass } from "@/lib/utils";
import { birdFillIcon, birdLineIcon } from "./contact-icons";

interface HeroLocationProps {
	location: string;
	locale?: string;
}

// The pin marks a fixed building, so show it only while the CV is in its city.
const MAPPED_LOCATIONS = new Set([
	"sapporo, hokkaido",
	"北海道札幌市",
	"홋카이도 삿포로",
	"札幌，北海道",
]);
const HeroLocationMap = dynamic(
	() =>
		import("@/components/sections/hero-location-map").then(
			(module) => module.HeroLocationMap,
		),
	{ ssr: false },
);

export function HeroLocation({ location, locale }: HeroLocationProps) {
	const serifFontClass = getFontClass(locale, "serif");
	const t = useTranslations();
	const [canRenderMap, setCanRenderMap] = useState<boolean>();
	const [hoverOpen, setHoverOpen] = useState(false);

	// Asking for WebGL is slow, so ask when the card first opens.
	function changeOpen(open: boolean) {
		setHoverOpen(open);
		if (!open || canRenderMap !== undefined) return;
		const canvas = document.createElement("canvas");
		const webglContext =
			canvas.getContext("webgl2") || canvas.getContext("webgl");
		setCanRenderMap(Boolean(webglContext));
		webglContext?.getExtension("WEBGL_lose_context")?.loseContext();
	}

	const isMapped = MAPPED_LOCATIONS.has(location.trim().toLowerCase());
	const Trigger = isMapped ? "button" : "span";
	const trigger = (
		<Trigger
			type={isMapped ? "button" : undefined}
			className="cv-contact-link group text-start"
		>
			<span className="relative h-4 w-4 shrink-0">
				<Icon
					icon={birdLineIcon}
					className="absolute inset-0 h-4 w-4 transition-opacity duration-200 group-hover:opacity-0"
				/>
				<Icon
					icon={birdFillIcon}
					className="absolute inset-0 h-4 w-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
				/>
			</span>
			<span className={cn(serifFontClass, "break-words")}>{location}</span>
		</Trigger>
	);

	if (!isMapped) return trigger;

	return (
		<HoverCard
			openDelay={120}
			closeDelay={120}
			open={hoverOpen}
			onOpenChange={changeOpen}
		>
			<HoverCardTrigger asChild>{trigger}</HoverCardTrigger>
			<HoverCardContent
				align="start"
				side="top"
				sideOffset={10}
				collisionPadding={16}
				className="cv-hover-card"
			>
				{canRenderMap && hoverOpen ? (
					<div className="cv-hover-card-picture">
						<HeroLocationMap label={t("content.lab")} />
					</div>
				) : null}
				<CardCaption
					title={t("content.lab")}
					detail={t("content.labAddress")}
					icon={null}
				/>
			</HoverCardContent>
		</HoverCard>
	);
}
