import "../../globals.css";
import "@fontsource/maple-mono/400.css";
import "@fontsource/maple-mono/700.css";

import { notFound } from "next/navigation";
import { getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import Script from "next/script";
import { fontVariables, getSerifStylesheet } from "@/app/fonts";
import { CVFooter } from "@/components/layout/cv-footer";
import { PaperBackground } from "@/components/layout/paper-background";
import { ThemeProvider } from "@/components/theme-provider";
import { InteractionSoundProvider } from "@/components/sound-provider";
import { type Locale, locales } from "@/i18n";
import { getDirection } from "@/lib/i18n-utils";


export const runtime = "edge";

export default async function SecondaryPageLocaleLayout({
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
	const serifStylesheet = getSerifStylesheet(localeTyped);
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
							<div className="relative z-10">
								{children}
								<CVFooter className="lg:hidden" showPreferences />
							</div>
						</InteractionSoundProvider>
					</ThemeProvider>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
