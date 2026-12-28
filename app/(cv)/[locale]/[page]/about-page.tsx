import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ReadingSection } from "@/components/layout/reading-text";
import { SecondaryPage } from "@/components/layout/secondary-page";
import { MarkdownDocuments } from "@/components/sections/cv-markdown";
import { DotModel } from "@/components/ui/dot-model";
import { MarkdownText } from "@/components/ui/markdown-text";
import { SectionTitle } from "@/components/ui/section-title";
import type { Locale } from "@/i18n";
import { appConfig } from "@/lib/config/app-config";
import { KEPT_IN_READER } from "@/lib/reader";
import { getSiteStatementSections } from "@/lib/site-statement";
import { cn } from "@/lib/utils";

const pageCopy: Record<Locale, { title: string; description: string }> = {
	en: {
		title: "About This Website",
		description:
			"How this website is built to be read by everyone, and what it knows about its visitors.",
	},
	zh: {
		title: "关于本网站",
		description: "这个网站的无障碍与隐私说明。",
	},
	ja: {
		title: "このウェブサイトについて",
		description: "このサイトのアクセシビリティとプライバシーについて。",
	},
};

const sectionIds = ["accessibility", "privacy", "copyrights"] as const;

export function aboutMetadata(locale: Locale): Metadata {
	const copy = pageCopy[locale] ?? pageCopy.en;

	return {
		title: `${copy.title} | ${appConfig.site.namesByLocale[locale]}`,
		description: copy.description,
	};
}

export async function AboutPage({ locale }: { locale: Locale }) {
	const t = await getTranslations({ locale, namespace: "full" });
	const sections = getSiteStatementSections(locale);

	return (
		<SecondaryPage
			locale={locale}
			figure={<DotModel scene="keycap" />}
			title={(pageCopy[locale] ?? pageCopy.en).title}
			contents={sections.map(({ title, entries }, index) => ({
				id: sectionIds[index],
				title,
				items: entries.map((entry, part) => ({
					id: `${sectionIds[index]}-${part + 1}`,
					title: entry.title,
				})),
			}))}
			back={t("back")}
		>
			<MarkdownDocuments
				locale={locale}
				texts={sections.flatMap(({ intro, finePrint, details, entries }) => [
					intro,
					finePrint,
					details,
					...entries.map(({ content }) => content),
				])}
			>
				{sections.map(
					({ title, intro, finePrint, details, entries }, index) => (
						<ReadingSection id={sectionIds[index]} key={title}>
							<SectionTitle icon={sectionIds[index]}>{title}</SectionTitle>
							<div className={cn("cv-paper cv-body", KEPT_IN_READER)}>
								<MarkdownText content={intro} />
								{finePrint ? (
									<MarkdownText content={finePrint} className="cv-fine-print" />
								) : null}
								{entries.length ? (
									<div className={cn("cv-rows", KEPT_IN_READER)}>
										{entries.map((entry, part) => (
											<article
												key={entry.title}
												id={`${sectionIds[index]}-${part + 1}`}
											>
												<h3 className="cv-locale-sans">{entry.title}</h3>
												<MarkdownText content={entry.content} />
											</article>
										))}
									</div>
								) : null}
								{details ? (
									<MarkdownText content={details} className="cv-margin-text" />
								) : null}
							</div>
						</ReadingSection>
					),
				)}
			</MarkdownDocuments>
		</SecondaryPage>
	);
}
