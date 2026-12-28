"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
	["year", 365 * 24 * 60],
	["month", 30 * 24 * 60],
	["week", 7 * 24 * 60],
	["day", 24 * 60],
	["hour", 60],
	["minute", 1],
];

function agoOf(date: string, now: number, locale: string) {
	const minutes = Math.max(0, now - Date.parse(date)) / 60_000;
	const [unit, length] =
		UNITS.find(([, length]) => minutes >= length) ?? UNITS[UNITS.length - 1];
	return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
		-Math.round(minutes / length),
		unit,
	);
}

/** Below "the end", as in a magazine: who wrote it, how it is set, and when. */
export function Colophon({ lastUpdated }: { lastUpdated: string }) {
	const t = useTranslations("colophon");
	const locale = useLocale();
	const [now, setNow] = useState<number>();

	useEffect(() => {
		setNow(Date.now());
		const interval = window.setInterval(() => setNow(Date.now()), 60_000);
		return () => window.clearInterval(interval);
	}, []);

	return (
		<dl className={cn(LEFT_OUT_OF_READER, "cv-colophon")}>
			<dt>{t("words")}</dt>
			<dd>{t("author")}</dd>
			<dt>{t("type")}</dt>
			<dd>{t("faces")}</dd>
			<dt>{t("updated")}</dt>
			<dd>
				<time dateTime={lastUpdated}>
					{/* The server does not know what time it is for the reader. */}
					{now ? agoOf(lastUpdated, now, locale) : lastUpdated.slice(0, 10)}
				</time>
			</dd>
		</dl>
	);
}
