import "@fontsource/maple-mono/400.css";
import "@fontsource/maple-mono/700.css";
import "katex/dist/katex.min.css";
import type { Metadata } from "next";
import { getSerifStylesheet } from "@/app/fonts";
import { Desk, DeskCorner } from "@/components/board/desk";
import { DeskRoom } from "@/components/board/desk-room";
import { SecondaryPage as Frame } from "@/components/layout/secondary-page";
import type { Locale } from "@/i18n";
import { AboutPage, aboutMetadata } from "./about-page";
import { FullPage, fullMetadata } from "./full-page";

// These are `/cv`, `/about` and the desk of the message wall, and nothing else. The segment is dynamic because
// next-on-pages accepts a prerendered page below `[locale]` only when its path
// ends in one.
export const dynamicParams = false;

export function generateStaticParams() {
	return [{ page: "cv" }, { page: "about" }, { page: "desk" }];
}

type Props = { params: Promise<{ locale: string; page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale, page } = await params;
	if (page === "desk")
		return { title: "留言板的桌子", robots: { index: false, follow: false } };
	return page === "about"
		? aboutMetadata(locale as Locale)
		: fullMetadata(locale as Locale);
}

export default async function SecondaryPage({ params }: Props) {
	const { locale, page } = await params;
	if (page === "desk") {
		return (
			<DeskRoom>
				<Frame
					locale={locale as Locale}
					figure={<DeskCorner />}
					title="留言板的桌子"
					back="返回首页"
				>
					<Desk />
				</Frame>
			</DeskRoom>
		);
	}
	// The local Chinese subsets have no symbols, which these longer texts use.
	const symbols = locale === "zh" ? getSerifStylesheet(locale) : null;
	return (
		<>
			{page === "about" ? (
				<AboutPage locale={locale as Locale} />
			) : (
				<FullPage locale={locale as Locale} />
			)}
			{/* Not before the page: Next.js scrolls to the first thing in here. */}
			{symbols ? (
				<link rel="stylesheet" href={symbols} precedence="default" />
			) : null}
		</>
	);
}
