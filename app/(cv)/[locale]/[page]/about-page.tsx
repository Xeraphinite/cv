import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SecondaryPage } from "@/components/layout/secondary-page";
import { MarkdownDocuments } from "@/components/sections/cv-markdown";
import { DotModel } from "@/components/ui/dot-model";
import { MarkdownText } from "@/components/ui/markdown-text";
import { SectionTitle } from "@/components/ui/section-title";
import type { Locale } from "@/i18n";
import { appConfig } from "@/lib/config/app-config";
import { getSiteStatementSections } from "@/lib/site-statement";

const pageCopy: Record<Locale, { title: string; description: string }> = {
	en: {
		title: "About This Website",
		description:
			"Accessibility, privacy, and analytics information for this CV website.",
	},
	zh: {
		title: "关于本网站",
		description: "本简历网站的无障碍、隐私与访问统计说明。",
	},
	ja: {
		title: "このウェブサイトについて",
		description:
			"この履歴書サイトのアクセシビリティ、プライバシー、アクセス解析に関する情報です。",
	},
};

const sectionIds = ["accessibility", "privacy"] as const;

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
			path="/about"
			figure={<DotModel scene="keycap" />}
			{...(pageCopy[locale] ?? pageCopy.en)}
			contents={sections.map(({ title }, index) => ({
				id: sectionIds[index],
				title,
			}))}
			back={t("back")}
		>
			<MarkdownDocuments
				texts={sections.flatMap(({ intro, details, entries }) => [
					intro,
					details,
					...entries.map(({ content }) => content),
				])}
			>
				{sections.map(({ title, intro, details, entries }, index) => (
					<section id={sectionIds[index]} key={title}>
						<SectionTitle icon={sectionIds[index]}>{title}</SectionTitle>
						<div className="cv-paper cv-body">
							<MarkdownText content={intro} />
							<div className="cv-rows">
								{entries.map((entry) => (
									<div key={entry.title}>
										<h3 className="cv-locale-sans">{entry.title}</h3>
										<MarkdownText content={entry.content} />
									</div>
								))}
							</div>
							<MarkdownText content={details} className="cv-margin-text" />
						</div>
					</section>
				))}
			</MarkdownDocuments>
		</SecondaryPage>
	);
}
