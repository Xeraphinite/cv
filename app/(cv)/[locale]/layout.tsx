import "../../globals.css";

import { notFound } from "next/navigation";
import { getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import Script from "next/script";
import { fontVariables, getSerifStylesheet } from "@/app/fonts";
import { getDirection } from "@/lib/i18n-utils";
import { type Locale, locales } from "@/i18n";
import { appConfig } from "@/lib/config/app-config";
import { CVFooter } from "@/components/layout/cv-footer";
import { PaperBackground } from "@/components/layout/paper-background";
import { SiteIcon } from "@/components/layout/site-icon";
import { ThemeProvider } from "@/components/theme-provider";
import { InteractionSoundProvider } from "@/components/sound-provider";
import { getCVLastUpdated } from "@/lib/load-cv-data";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ locale: string }>;
}) {
	const { locale } = await params;
	const localeTyped = locale as Locale;
	const localePath =
		localeTyped === appConfig.intl.defaultLocale ? "/" : `/${localeTyped}`;

	const currentTitle = appConfig.site.namesByLocale[localeTyped];
	const currentDescription = appConfig.site.namesByLocale[localeTyped];

	return {
		metadataBase: new URL(appConfig.site.metadataBase),
		title: currentTitle,
		description: currentDescription,
		keywords: [
			"Keyou Zheng",
			"郑恪悠",
			"CV",
			"Resume",
			"研究生",
			"Graduate Student",
		],
		authors: [{ name: "Keyou Zheng" }],
		creator: "Keyou Zheng",
		publisher: "Keyou Zheng",
		generator: "Next.js",
		robots: "index, follow",
		icons: {
			icon: [
				{ url: "/favicon.png", type: "image/png", sizes: "48x48" },
				{ url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
			],
			shortcut: ["/favicon.png"],
			apple: [
				{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" },
			],
		},
		alternates: {
			canonical: localePath,
			languages: Object.fromEntries(
				locales.map((loc) => [
					loc,
					loc === appConfig.intl.defaultLocale ? "/" : `/${loc}`,
				]),
			),
		},
		openGraph: {
			title: currentTitle,
			description: currentDescription,
			type: "profile",
			locale: localeTyped,
			alternateLocale: locales.filter((loc) => loc !== localeTyped),
			siteName: "Keyou Zheng - Professional CV",
			images: [
				{
					url: "/icon.png",
					width: 1024,
					height: 1024,
					alt: "Keyou Zheng",
				},
			],
		},
		twitter: {
			card: "summary",
			title: currentTitle,
			description: currentDescription,
			images: ["/icon.png"],
		},
	};
}

export function generateStaticParams() {
	return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ locale: string }>;
}) {
	const { locale } = await params;
	const localeTyped = locale as Locale;

	if (!locales.includes(localeTyped)) {
		notFound();
	}

	const messages = await getMessages({ locale: localeTyped });
	const direction = getDirection(localeTyped);
	// The Chinese home page is covered by the two checked local subsets.
	const serifStylesheet =
		localeTyped === "zh" ? null : getSerifStylesheet(localeTyped);
	const lastUpdated = await getCVLastUpdated(localeTyped);
	const umamiWebsiteId =
		process.env.UMAMI_WEBSITE_ID || process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
	const umamiScriptUrl =
		process.env.UMAMI_SCRIPT_URL ||
		process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL ||
		"https://cloud.umami.is/script.js";

	return (
		<html lang={localeTyped} dir={direction} suppressHydrationWarning>
			<head>
				{serifStylesheet ? (
					<>
						<link href="https://fonts.googleapis.com" rel="preconnect" />
						<link
							crossOrigin=""
							href="https://fonts.gstatic.com"
							rel="preconnect"
						/>
						<link href={serifStylesheet} rel="stylesheet" />
					</>
				) : null}
			</head>
			<body className={fontVariables}>
				{umamiWebsiteId ? (
					<Script
						src={umamiScriptUrl}
						data-website-id={umamiWebsiteId}
						strategy="afterInteractive"
					/>
				) : null}
				<NextIntlClientProvider locale={localeTyped} messages={messages}>
					<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
						<InteractionSoundProvider>
							<PaperBackground />
							<SiteIcon />
							<div className="relative z-10">
								{children}
								<CVFooter
									className="lg:hidden"
									lastUpdated={lastUpdated}
									showPreferences
								/>
							</div>
						</InteractionSoundProvider>
					</ThemeProvider>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
