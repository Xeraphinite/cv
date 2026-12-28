"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Icon } from "@/components/ui/icon";
import { hereNow, watchHere } from "@/lib/here";
import type { Visits } from "@/lib/visit-keeper";

const loadCard = () => import("./visit-card");
// The world is only for those who ask.
const VisitCard = dynamic(() => loadCard().then((module) => module.VisitCard), {
	ssr: false,
	loading: () => <div className="cv-visit-card" />,
});

// The page holds two footers, and only one of them asks.
let request: Promise<Visits | null> | undefined;
// The next page has the number from the start.
let known: Visits | null = null;

function loadVisits() {
	request ??= fetch("/api/visits")
		.then((response) => (response.ok ? response.json() : null))
		.catch(() => null)
		.then((value: Visits | null) => {
			known = value;
			return value;
		});
	return request;
}

/**
 * How often people came by. Its card tells who is here now and where the last
 * visitor came from. It shows nothing until there is a number, and its line is
 * kept free for it.
 */
export function VisitCount() {
	const t = useTranslations("footer");
	const [visits, setVisits] = useState(known);
	const [isLate] = useState(!known);
	const [isMissing, setIsMissing] = useState(false);
	const here = useSyncExternalStore(watchHere, hereNow, () => undefined);

	useEffect(() => {
		let isHere = true;
		void loadVisits().then((value) => {
			if (!isHere) return;
			setVisits(value);
			setIsMissing(!value?.visits);
		});
		return () => {
			isHere = false;
		};
	}, []);

	// Without a number the other two stand in the middle.
	if (isMissing) return null;

	// The number comes later, so its place is kept free.
	if (!visits?.visits)
		return (
			<span
				className="cv-label invisible inline-flex h-7 items-center gap-1.5 px-2"
				aria-hidden="true"
			>
				<span className="size-3.5" />
				{t("visits", { count: 100 })}
			</span>
		);

	return (
		<HoverCard openDelay={120} closeDelay={120}>
			<HoverCardTrigger asChild>
				<button
					type="button"
					data-late={isLate ? "" : undefined}
					className="cv-visit-count cv-label cv-locale-sans inline-flex h-7 items-center gap-1.5 rounded-md px-2 hover:text-foreground"
					onPointerEnter={() => void loadCard()}
				>
					<Icon icon="mingcute:foot-line" className="h-3.5 w-3.5" />
					{t("visits", { count: visits.visits })}
				</button>
			</HoverCardTrigger>
			<HoverCardContent
				side="top"
				sideOffset={8}
				collisionPadding={16}
				className="cv-hover-card"
			>
				<VisitCard visits={visits} here={here} />
			</HoverCardContent>
		</HoverCard>
	);
}
