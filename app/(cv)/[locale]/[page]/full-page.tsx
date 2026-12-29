import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SecondaryPage } from "@/components/layout/secondary-page";
import { AnimatedHanziSignature } from "@/components/sections/animated-hanzi-signature";
import { ContactsProvider } from "@/components/sections/contact-card";
import { ContactList } from "@/components/sections/contact-list";
import { CVMarkdown } from "@/components/sections/cv-markdown";
import { FullCV, fullSectionsOf } from "@/components/sections/full-cv";
import { LauraTitle } from "@/components/sections/laura-title";
import { PdfLink } from "@/components/sections/pdf-link";
import type { Locale } from "@/i18n";
import { appConfig } from "@/lib/config/app-config";
import { getCVData, getCVLastUpdated } from "@/lib/load-cv-data";
import { getVerifiedSocialProfileData } from "@/lib/social-profile-data";

export async function fullMetadata(locale: Locale): Promise<Metadata> {
	const t = await getTranslations({ locale, namespace: "full" });

	return {
		title: `${t("title")} | ${appConfig.site.namesByLocale[locale]}`,
		description: t("description"),
	};
}

export async function FullPage({ locale }: { locale: Locale }) {
	const [t, tSection, data, lastUpdated] = await Promise.all([
		getTranslations({ locale, namespace: "full" }),
		getTranslations({ locale, namespace: "sections" }),
		getCVData(locale),
		getCVLastUpdated(locale),
	]);
	if (!data) notFound();
	const { hero } = data;

	return (
		<SecondaryPage
			locale={locale}
			figure={
				<div>
					<AnimatedHanziSignature
						text={(hero.furiganaName || hero.name).replaceAll("|", "")}
						reading={locale === "ja" ? hero.furigana : undefined}
					/>
					<p className="cv-hero-english-name mt-2 text-muted-foreground/85">
						<LauraTitle text={hero.enName || hero.name} />
					</p>
				</div>
			}
			title={t("title")}
			action={
				<div className="mt-4 flex flex-col [&>*:not(:last-child)]:mb-3">
					<ContactsProvider
						hero={hero}
						socialProfiles={getVerifiedSocialProfileData()}
					>
						<ContactList location={hero.location} />
					</ContactsProvider>
					<PdfLink name={hero.name} locale={locale} lastUpdated={lastUpdated} />
				</div>
			}
			contents={fullSectionsOf(data).map((id) => ({
				id,
				title: tSection(id),
				items:
					id === "experience"
						? data.experience.map(({ position }, index) => ({
								id: `${id}-${index + 1}`,
								title: position,
							}))
						: undefined,
			}))}
			back={t("back")}
		>
			<CVMarkdown data={data} locale={locale} full>
				<FullCV data={data} />
			</CVMarkdown>
		</SecondaryPage>
	);
}
