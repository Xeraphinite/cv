import "@fontsource/maple-mono/400.css";
import "@fontsource/maple-mono/700.css";
import "katex/dist/katex.min.css";
import type { Metadata } from "next";
import { getSerifStylesheet } from "@/app/fonts";
import type { Locale } from "@/i18n";
import { AboutPage, aboutMetadata } from "./about-page";
import { FullPage, fullMetadata } from "./full-page";

// These are `/full` and `/about` and nothing else. The segment is dynamic because
// next-on-pages accepts a prerendered page below `[locale]` only when its path
// ends in one.
export const dynamicParams = false;

export function generateStaticParams() {
	return [{ page: "full" }, { page: "about" }];
}

type Props = { params: Promise<{ locale: string; page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale, page } = await params;
	return page === "about"
		? aboutMetadata(locale as Locale)
		: fullMetadata(locale as Locale);
}

export default async function SecondaryPage({ params }: Props) {
	const { locale, page } = await params;
	// The local Chinese subsets have no symbols, which these longer texts use.
	const symbols = locale === "zh" ? getSerifStylesheet(locale) : null;
	return (
		<>
			{symbols ? (
				<link rel="stylesheet" href={symbols} precedence="default" />
			) : null}
			{page === "about" ? (
				<AboutPage locale={locale as Locale} />
			) : (
				<FullPage locale={locale as Locale} />
			)}
		</>
	);
}
