import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { FillIcon } from "@/components/ui/fill-icon";
import { PleadingMark } from "@/components/sections/pleading-mark";
import type { Locale } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
import { getCVLastUpdated } from "@/lib/load-cv-data";
import { CVFooter } from "./cv-footer";
import { PageContents } from "./page-contents";
import { ReadingText } from "./reading-text";

/**
 * The frame of every page besides the home page. It has the same columns, so
 * the text, the margin and the footer stay where they were on the way here.
 */
export async function SecondaryPage({
	locale,
	figure,
	title,
	action,
	contents,
	back,
	children,
}: {
	locale: Locale;
	/** Stands where the home page has the portrait. */
	figure: ReactNode;
	/** The figure says it to the eye, so only screen readers get the words. */
	title: string;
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
							<Link
								prefetch={false}
								href={createLocalizedPath("/", locale)}
								className="cv-contact-link group"
							>
								<FillIcon
									line="mingcute:arrow-left-line"
									fill="mingcute:arrow-left-fill"
								/>
								{back}
							</Link>
							<h1 className="sr-only">{title}</h1>
							{figure}
							{action}
							<nav aria-label={t("contents")} className="lg:hidden">
								<ul className="cv-aside-list">
									{contents.map((entry) => (
										<li key={entry.id}>
											<a href={`#${entry.id}`} className="cv-contact-link">
												{entry.title}
											</a>
										</li>
									))}
								</ul>
							</nav>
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

					<ReadingText>
						{children}
						<PleadingMark />
					</ReadingText>
				</div>
			</div>
		</main>
	);
}
