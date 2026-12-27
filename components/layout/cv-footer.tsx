"use client";

import { FillIcon } from "@/components/ui/fill-icon";
import { Icon } from "@/components/ui/icon";
import clsx from "clsx";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { NotedLink } from "@/components/ui/tap-card";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Locale } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
import { PreferencesControl } from "./preferences-control";
import { VisitCount } from "./visit-count";

interface CVFooterProps {
	className?: string;
	compact?: boolean;
	showPreferences?: boolean;
	lastUpdated?: string;
}

export function CVFooter({
	className,
	compact = false,
	showPreferences = false,
	lastUpdated,
}: CVFooterProps) {
	const t = useTranslations();
	const locale = useLocale() as Locale;
	const [now, setNow] = useState<number | null>(null);

	const { relativeUpdated, updateToneClass } = useMemo(() => {
		// Keep the server and first client render identical across minute boundaries.
		if (now === null) {
			return {
				relativeUpdated: lastUpdated?.slice(0, 10) ?? "",
				updateToneClass: "text-foreground/80",
			};
		}
		const parsedUpdatedAt = lastUpdated ? new Date(lastUpdated) : null;
		const safeDate =
			parsedUpdatedAt && !Number.isNaN(parsedUpdatedAt.getTime())
				? parsedUpdatedAt
				: new Date(now);
		const diffMs = safeDate.getTime() - now;
		const elapsedMs = Math.max(0, now - safeDate.getTime());

		const ranges: Array<[Intl.RelativeTimeFormatUnit, number]> = [
			["year", 1000 * 60 * 60 * 24 * 365],
			["month", 1000 * 60 * 60 * 24 * 30],
			["week", 1000 * 60 * 60 * 24 * 7],
			["day", 1000 * 60 * 60 * 24],
			["hour", 1000 * 60 * 60],
			["minute", 1000 * 60],
		];

		const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
		let text = rtf.format(0, "minute");

		for (const [unit, ms] of ranges) {
			if (Math.abs(diffMs) >= ms || unit === "minute") {
				text = rtf.format(Math.round(diffMs / ms), unit);
				break;
			}
		}

		let toneClass = "text-foreground/80";
		if (elapsedMs < 1000 * 60 * 30) {
			toneClass = "text-foreground";
		} else if (elapsedMs < 1000 * 60 * 60 * 6) {
			toneClass = "text-foreground/85";
		} else if (elapsedMs < 1000 * 60 * 60 * 24) {
			toneClass = "text-foreground/80";
		} else if (elapsedMs < 1000 * 60 * 60 * 24 * 7) {
			toneClass = "text-foreground/80";
		} else if (elapsedMs < 1000 * 60 * 60 * 24 * 30) {
			toneClass = "text-foreground/80";
		}

		return { relativeUpdated: text, updateToneClass: toneClass };
	}, [locale, lastUpdated, now]);
	const aboutWebsiteHref = createLocalizedPath("/about", locale);
	const forRobotsHref = createLocalizedPath("/llms.txt", locale);
	const copyrightYear = useMemo(() => {
		if (now !== null) return new Date(now).getFullYear();
		const parsedUpdatedAt = lastUpdated ? new Date(lastUpdated) : null;
		if (parsedUpdatedAt && !Number.isNaN(parsedUpdatedAt.getTime())) {
			return parsedUpdatedAt.getUTCFullYear();
		}
		return 2026;
	}, [lastUpdated, now]);
	const copyrightText = `© ${copyrightYear} Xeraphinite. All rights reserved.`;
	useEffect(() => {
		setNow(Date.now());
		const interval = window.setInterval(() => {
			setNow(Date.now());
		}, 60_000);

		return () => {
			window.clearInterval(interval);
		};
	}, []);

	return (
		<footer
			className={clsx(
				"mx-auto mt-14 max-w-2xl bg-transparent sm:mt-12",
				className,
			)}
		>
			<TooltipProvider delayDuration={120}>
				<div
					className={clsx(
						"text-foreground/80 text-sm max-[319px]:-mx-3 sm:px-4",
						compact ? "pt-0 pb-2" : "pt-7 pb-5 sm:pt-6 sm:pb-3",
					)}
				>
					<div className="flex flex-nowrap items-center justify-center gap-x-1 whitespace-nowrap max-[359px]:flex-wrap">
						<Tooltip>
							<TooltipTrigger asChild>
								<div className="cv-locale-sans flex items-center gap-1.5">
									<Icon icon="mingcute:calendar-line" className="h-3.5 w-3.5" />
									<span className={clsx("transition-colors", updateToneClass)}>
										{relativeUpdated}
									</span>
								</div>
							</TooltipTrigger>
							<TooltipContent side="top">
								<span>{t("tooltips.footer.lastUpdated")}</span>
							</TooltipContent>
						</Tooltip>

						<VisitCount />

						{showPreferences ? <PreferencesControl /> : null}
					</div>

					<div className="cv-locale-sans mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-foreground/75">
						<NotedLink
							href={forRobotsHref}
							title={t("footer.forRobots")}
							note={t("tooltips.footer.forRobots")}
						>
							<Link
								prefetch={false}
								href={forRobotsHref}
								className="group inline-flex items-center gap-1 transition-colors hover:text-foreground"
							>
								<FillIcon
									line="mingcute:robot-line"
									fill="mingcute:robot-fill"
									className="h-3.5 w-3.5"
								/>
								<span>{t("footer.forRobots")}</span>
							</Link>
						</NotedLink>
						<NotedLink
							href={aboutWebsiteHref}
							title={t("footer.aboutWebsite")}
							note={t("tooltips.footer.aboutWebsite")}
						>
							<Link
								prefetch={false}
								href={aboutWebsiteHref}
								className="group inline-flex items-center gap-1 transition-colors hover:text-foreground"
							>
								<FillIcon
									line="mingcute:information-line"
									fill="mingcute:information-fill"
									className="h-3.5 w-3.5"
								/>
								{t("footer.aboutWebsite")}
							</Link>
						</NotedLink>
					</div>

					<div className="mt-2 text-center">
						<span className="whitespace-nowrap text-foreground/80">
							{copyrightText}
						</span>
					</div>
				</div>
			</TooltipProvider>
		</footer>
	);
}
