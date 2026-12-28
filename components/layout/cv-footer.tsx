"use client";

import clsx from "clsx";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { FillIcon } from "@/components/ui/fill-icon";
import { NotedLink } from "@/components/ui/tap-card";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Locale } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
import { PreferencesControl } from "./preferences-control";
import { VisitCount } from "./visit-count";

interface CVFooterProps {
	className?: string;
	compact?: boolean;
	showPreferences?: boolean;
}

/**
 * Only what can be pressed. When the page was updated stands at the end of the
 * text (`Colophon`), and the copyright on the page about this website.
 */
export function CVFooter({
	className,
	compact = false,
	showPreferences = false,
}: CVFooterProps) {
	const t = useTranslations();
	const locale = useLocale() as Locale;
	const aboutWebsiteHref = createLocalizedPath("/about", locale);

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
						"cv-locale-sans text-foreground/80 text-sm max-[319px]:-mx-3 sm:px-4",
						compact ? "pt-0 pb-2" : "pt-7 pb-5 sm:pt-6 sm:pb-3",
					)}
				>
					<div className="flex flex-wrap items-center justify-center gap-x-2 whitespace-nowrap">
						{showPreferences ? <PreferencesControl /> : null}
						<NotedLink
							href={aboutWebsiteHref}
							title={t("footer.aboutWebsite")}
							note={t("tooltips.footer.aboutWebsite")}
						>
							<Link
								prefetch
								href={aboutWebsiteHref}
								className="cv-label group inline-flex h-7 items-center gap-1.5 px-2 transition-colors hover:text-foreground"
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
					{/* The number comes later, so its line is kept free. */}
					<div className="mt-1 flex h-7 items-center justify-center whitespace-nowrap">
						<VisitCount />
					</div>
				</div>
			</TooltipProvider>
		</footer>
	);
}
