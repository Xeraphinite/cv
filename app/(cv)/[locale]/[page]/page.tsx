import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { FullCV } from "@/components/sections/full-cv";
import { type Locale, localeLabels, locales } from "@/i18n";
import { appConfig } from "@/lib/config/app-config";
import { createLocalizedPath } from "@/lib/i18n-utils";
import { getCVData } from "@/lib/load-cv-data";

// This is `/full` and nothing else. The segment is dynamic because next-on-pages
// accepts a prerendered page below `[locale]` only when its path ends in one.
export const dynamicParams = false;

export function generateStaticParams() {
	return [{ page: "full" }];
}

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const locale = (await params).locale as Locale;
	const t = await getTranslations({ locale, namespace: "full" });

	return {
		title: `${t("title")} | ${appConfig.site.namesByLocale[locale]}`,
		description: t("description"),
	};
}

export default async function FullTextPage({ params }: Props) {
	const locale = (await params).locale as Locale;
	const [t, data] = await Promise.all([
		getTranslations({ locale, namespace: "full" }),
		getCVData(locale),
	]);
	if (!data) notFound();

	return (
		<main className="min-h-screen bg-transparent">
			<div className="cv-container cv-container--text py-4 sm:py-6 lg:py-8">
				<header className="mb-5 sm:mb-6 lg:mb-8">
					<h1 className="cv-section-title">{t("title")}</h1>
					<p className="cv-body text-foreground">{t("description")}</p>
					<nav
						aria-label="Language"
						className="cv-locale-sans mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-foreground/80"
					>
						{locales.map((supported) => (
							<Link
								key={supported}
								href={createLocalizedPath("/full", supported)}
								lang={supported}
								hrefLang={supported}
								aria-current={supported === locale ? "page" : undefined}
								className="transition-colors hover:text-foreground aria-[current]:font-semibold aria-[current]:text-foreground"
							>
								{localeLabels[supported]}
							</Link>
						))}
					</nav>
				</header>
				<FullCV data={data} />
				<p className="mt-10">
					<Link
						href={createLocalizedPath("/", locale)}
						className="cv-locale-sans inline-url-link text-base"
					>
						<span className="inline-url-link-text">{t("back")}</span>
					</Link>
				</p>
			</div>
		</main>
	);
}
