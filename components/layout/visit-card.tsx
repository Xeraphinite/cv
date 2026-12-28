"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { placeName } from "@/lib/city-names";
import type { Here } from "@/lib/guests";
import type { Visits } from "@/lib/visits";
import { COLUMNS, DOTS, ROWS } from "@/lib/world";

/** The dots of some countries as one line of round points. */
const dotsOf = (countries: Iterable<string>) =>
	[...countries]
		.flatMap((code) => DOTS[code]?.split(" ") ?? [])
		.flatMap((run) => {
			const [first, count = 1] = run.split("+").map(Number);
			return Array.from({ length: count }, (_, i) => first + i);
		})
		.map(
			(place) =>
				`M${(place % COLUMNS) + 0.5} ${Math.floor(place / COLUMNS) + 0.5}h0`,
		)
		.join("");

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
 * Where people came from: the world in ink dots with the Pacific in the middle.
 * Countries of visitors are darker, and the one of the last visitor blinks.
 */
export function VisitCard({ visits, here }: { visits: Visits; here?: Here }) {
	const t = useTranslations("visits");
	const locale = useLocale();
	const last = here?.last;
	const lastCountry = last?.country;
	const [land, visited, latest] = useMemo(() => {
		const from = new Set(visits.places);
		if (lastCountry) from.delete(lastCountry);
		return [
			dotsOf(
				Object.keys(DOTS).filter(
					(code) => !from.has(code) && code !== lastCountry,
				),
			),
			dotsOf(from),
			dotsOf(lastCountry ? [lastCountry] : []),
		];
	}, [visits.places, lastCountry]);

	return (
		<div role="status" className="cv-visit-card cv-locale-sans">
			<svg viewBox={`0 0 ${COLUMNS} ${ROWS}`} aria-hidden="true">
				<path d={land} />
				<path d={visited} />
				<path d={latest} />
			</svg>
			{last ? (
				<p>
					<span>
						{t("last", { when: sinceOf(last.at, locale) ?? t("justNow") })}
					</span>
					<strong>{placeName(last, locale)}</strong>
				</p>
			) : null}
			<p>
				{here ? <span>{t("online", { count: here.online })}</span> : null}
				<span>
					{t("countries", {
						count: visits.countries,
						since: new Intl.DateTimeFormat(locale, {
							year: "numeric",
							month: "long",
							timeZone: "UTC",
						}).format(new Date(visits.since)),
					})}
				</span>
			</p>
		</div>
	);
}
