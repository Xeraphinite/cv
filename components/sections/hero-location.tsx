"use client";

import { CardCaption } from "@/components/ui/card-caption";
import { Icon } from "@/components/ui/icon";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { birdFillIcon, birdLineIcon } from "./contact-icons";

interface HeroLocationProps {
	location: string;
}

// The pin marks a fixed building, so show it only while the CV is in its city.
const MAPPED_LOCATIONS = new Set([
	"sapporo, hokkaido",
	"札幌，北海道",
	"札幌、北海道",
	"삿포로, 홋카이도",
]);
const HeroLocationMap = dynamic(
	() =>
		import("@/components/sections/hero-location-map").then(
			(module) => module.HeroLocationMap,
		),
	{ ssr: false },
);

/** Asks for the picture of the map while the card is still about to open. */
function fetchPicture() {
	const isDark = document.documentElement.classList.contains("dark");
	new Image().src = `/images/previews/map-${isDark ? "dark" : "light"}.webp`;
}

/** Someone who only passes by on the way to another card gets the picture. */
const LIVE_AFTER_MS = 600;

function hasWebGl() {
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("webgl2") || canvas.getContext("webgl");
	context?.getExtension("WEBGL_lose_context")?.loseContext();
	return Boolean(context);
}

/**
 * A picture of the map, and after a moment the map itself on top of it. The map
 * keeps the page busy for half a second, so it may not start on the way past.
 */
function MapPicture({ label }: { label: string }) {
	const [isLive, setIsLive] = useState(false);

	useEffect(() => {
		const timeout = window.setTimeout(
			() => setIsLive(hasWebGl()),
			LIVE_AFTER_MS,
		);
		return () => window.clearTimeout(timeout);
	}, []);

	return (
		<div className="cv-hover-card-picture hero-location-still">
			{isLive ? <HeroLocationMap label={label} /> : null}
		</div>
	);
}

export function HeroLocation({ location }: HeroLocationProps) {
	const t = useTranslations();

	const isMapped = MAPPED_LOCATIONS.has(location.trim().toLowerCase());
	const Trigger = isMapped ? "button" : "span";
	const trigger = (
		<Trigger
			type={isMapped ? "button" : undefined}
			className="cv-contact-link group text-start"
			onPointerEnter={isMapped ? fetchPicture : undefined}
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
			<span className="break-words">{location}</span>
		</Trigger>
	);

	if (!isMapped) return trigger;

	return (
		<HoverCard>
			<HoverCardTrigger asChild>{trigger}</HoverCardTrigger>
			<HoverCardContent
				align="start"
				side="top"
				sideOffset={10}
				collisionPadding={16}
				className="cv-hover-card"
			>
				<MapPicture label={t("content.lab")} />
				<CardCaption
					title={t("content.lab")}
					detail={t("content.labAddress")}
					icon={null}
				/>
			</HoverCardContent>
		</HoverCard>
	);
}
