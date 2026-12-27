"use client";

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
	const mapLabel = t("content.lab");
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
					icon="mingcute:snow-line"
					className="absolute inset-0 h-4 w-4 transition-opacity duration-200 group-hover:opacity-0"
				/>
				<Icon
					icon="mingcute:snow-fill"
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
				className="w-72 overflow-hidden rounded-xl p-0"
			>
				{canRenderMap && hoverOpen ? (
					<HeroLocationMap locationLabel={mapLabel} />
				) : (
					<div className="flex h-20 items-center gap-3 bg-popover px-3 py-2">
						<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#9f7a63]">
							<Icon icon="mingcute:snow-fill" className="h-4 w-4 text-white" />
						</div>
						<p
							className={cn(
								serifFontClass,
								"min-w-0 break-words text-foreground text-sm leading-snug",
							)}
						>
							{mapLabel}
						</p>
					</div>
				)}
			</HoverCardContent>
		</HoverCard>
	);
}
