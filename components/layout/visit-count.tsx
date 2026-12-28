"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Here } from "@/lib/guests";
import { hereNow, watchHere } from "@/lib/here";
import type { Visits } from "@/lib/visits";

// The page holds two footers, and only one of them asks.
let request: Promise<Visits | null> | undefined;

function loadVisits() {
	request ??= fetch("/api/visits")
		.then((response) => (response.ok ? response.json() : null))
		.catch(() => null);
	return request;
}

/** "日本 Sapporo" and "Sapporo, Japan". */
function nameOf({ country, city }: NonNullable<Here["last"]>, locale: string) {
	let name = country;
	try {
		name =
			new Intl.DisplayNames(locale, { type: "region" }).of(country) ?? name;
	} catch {
		// Cloudflare has codes of its own, such as T1 for Tor.
	}
	if (!city) return name;
	return /^(zh|ja|yue|ko)/.test(locale)
		? `${name} ${city}`
		: `${city}, ${name}`;
}

/** How long ago, or nothing when it is less than two minutes. */
function sinceOf(at: number, locale: string) {
	const minutes = Math.round((Date.now() - at) / 60_000);
	if (minutes < 2) return;
	const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
	if (minutes < 60) return format.format(-minutes, "minute");
	if (minutes < 60 * 24)
		return format.format(-Math.round(minutes / 60), "hour");
	return format.format(-Math.round(minutes / 60 / 24), "day");
}

/**
 * How often people came by. Pointing at it or pressing it tells who is here now
 * and where the last visitor came from. It shows nothing until there is a number.
 */
export function VisitCount() {
	const t = useTranslations();
	const locale = useLocale();
	const [visits, setVisits] = useState<Visits | null>(null);
	const [isOpen, setIsOpen] = useState(false);
	const here = useSyncExternalStore(watchHere, hereNow, () => undefined);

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

	const last = here?.last;
	const when = last && sinceOf(last.at, locale);
	const place = last && nameOf(last, locale);

	return (
		<Tooltip open={isOpen} onOpenChange={setIsOpen}>
			<TooltipTrigger asChild>
				<button
					type="button"
					className="cv-visit-count cv-locale-sans flex items-center gap-1.5 rounded-md"
					onClick={(event) => {
						// A finger has no other way to it. Radix would close it again.
						event.preventDefault();
						setIsOpen(true);
					}}
				>
					<Icon icon="mingcute:foot-line" className="h-3.5 w-3.5" />
					<span>{t("footer.visits", { count: visits.visits })}</span>
				</button>
			</TooltipTrigger>
			<TooltipContent side="top" className="cv-tip-lines">
				{here ? (
					<span>{t("tooltips.footer.online", { count: here.online })}</span>
				) : null}
				{place ? (
					<span>
						{when
							? t("tooltips.footer.lastVisitor", { place, when })
							: t("tooltips.footer.lastVisitorNow", { place })}
					</span>
				) : null}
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
