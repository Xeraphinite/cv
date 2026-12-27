"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Visits } from "@/lib/visits";

// The page holds two footers, and only one of them asks.
let request: Promise<Visits | null> | undefined;

function loadVisits() {
	request ??= fetch("/api/visits")
		.then((response) => (response.ok ? response.json() : null))
		.catch(() => null);
	return request;
}

/** How often people came by. It shows nothing until there is a number. */
export function VisitCount() {
	const t = useTranslations();
	const locale = useLocale();
	const [visits, setVisits] = useState<Visits | null>(null);

	useEffect(() => {
		let isHere = true;
		void loadVisits().then((value) => {
			if (isHere) setVisits(value);
		});
		return () => {
			isHere = false;
		};
	}, []);

	if (!visits?.visits) return null;

	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<div className="cv-visit-count cv-locale-sans ms-2 flex items-center gap-1.5">
					<Icon icon="mingcute:foot-line" className="h-3.5 w-3.5" />
					<span>{t("footer.visits", { count: visits.visits })}</span>
				</div>
			</TooltipTrigger>
			<TooltipContent side="top">
				<span>
					{t("tooltips.footer.visits", {
						since: new Intl.DateTimeFormat(locale, {
							year: "numeric",
							month: "long",
							timeZone: "UTC",
						}).format(new Date(visits.since)),
						countries: visits.countries,
					})}
				</span>
			</TooltipContent>
		</Tooltip>
	);
}
