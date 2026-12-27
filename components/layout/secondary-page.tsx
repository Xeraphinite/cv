import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { FillIcon } from "@/components/ui/fill-icon";
import { Icon } from "@/components/ui/icon";
import { PleadingMark } from "@/components/sections/pleading-mark";
import { type Locale, localeFlags, localeLabels, locales } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
import { getCVLastUpdated } from "@/lib/load-cv-data";
import { CVFooter } from "./cv-footer";
import { PageContents } from "./page-contents";

/**
 * The frame of every page besides the home page. It has the same columns, so
 * the text, the margin and the footer stay where they were on the way here.
 */
export async function SecondaryPage({
	locale,
	path,
	figure,
	title,
	description,
	action,
	contents,
	back,
	children,
}: {
	locale: Locale;
	path: string;
	/** Stands where the home page has the portrait. */
	figure: ReactNode;
	title: string;
	description: string;
	/** What the reader can do with the page as a whole. */
	action?: ReactNode;
	contents: { id: string; title: string }[];
	back: string;
	children: ReactNode;
}) {
	const t = await getTranslations({ locale, namespace: "common" });

	return (
		<main className="min-h-screen bg-transparent">
			<div className="cv-container cv-container--margin pt-4 sm:pt-0 lg:pt-4 lg:pb-6">
				<div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-10">
					<div className="pt-4 lg:sticky lg:top-4 lg:bottom-4 lg:flex lg:h-[calc(100vh-2rem)] lg:flex-col">
						<header className="cv-aside mb-4 lg:mb-0 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
							{figure}
							<div>
								<h1 className="cv-section-title mb-1">{title}</h1>
								<p className="cv-body text-balance">{description}</p>
							</div>
							{action}
							<nav aria-label={t("contents")} className="lg:hidden">
								<ul className="cv-aside-list cv-locale-serif">
									{contents.map((entry) => (
										<li key={entry.id}>
											<a href={`#${entry.id}`} className="cv-contact-link">
												{entry.title}
											</a>
										</li>
									))}
								</ul>
							</nav>
							<nav
								aria-label="Language"
								className="cv-locale-sans flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-foreground/80"
							>
								{locales.map((supported) => (
									<Link
										key={supported}
										prefetch={false}
										href={createLocalizedPath(path, supported)}
										lang={supported}
										hrefLang={supported}
										aria-current={supported === locale ? "page" : undefined}
										className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground aria-[current]:font-semibold aria-[current]:text-foreground"
									>
										<Icon
											icon={localeFlags[supported]}
											className="h-4 w-4"
											aria-hidden="true"
										/>
										{localeLabels[supported]}
									</Link>
								))}
							</nav>
							<Link
								prefetch={false}
								href={createLocalizedPath("/", locale)}
								className="cv-contact-link cv-locale-serif group"
							>
								<FillIcon
									line="mingcute:arrow-left-line"
									fill="mingcute:arrow-left-fill"
								/>
								{back}
							</Link>
						</header>
						<div className="hidden lg:block">
							<CVFooter
								compact
								showPreferences
								className="block max-w-none"
								lastUpdated={await getCVLastUpdated(locale)}
							/>
						</div>
					</div>

					<PageContents label={t("contents")} entries={contents} />

					<div className="cv-sections-stack pt-4 lg:pb-4">
						{children}
						<PleadingMark />
					</div>
				</div>
			</div>
		</main>
	);
}
