import "../../globals.css";
import "@/components/layout/code-fonts";

import { notFound } from "next/navigation";
import { getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import {
	firstScreen,
	fontVariables,
	japanese,
	latin,
	baseVariables,
} from "@/app/fonts";
import fontsAhead from "@/app/fonts/ahead.generated.json";
import { createLocalizedPath, getDirection } from "@/lib/i18n-utils";
import { type Locale, locales } from "@/i18n";
import { appConfig } from "@/lib/config/app-config";
import { CVFooter } from "@/components/layout/cv-footer";
import { ForRobots } from "@/components/layout/for-robots";
import { LanguageHint } from "@/components/layout/language-hint";
import { FirstArrival } from "@/components/layout/first-arrival";
import { FontsAhead } from "@/components/layout/fonts-ahead";
import { SiteIcon } from "@/components/layout/site-icon";
import { ThemeProvider } from "@/components/theme-provider";
import { InteractionSoundProvider } from "@/components/sound-provider";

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
	const currentDescription = appConfig.site.descriptionsByLocale[localeTyped];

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
			types: {
				"text/markdown": createLocalizedPath("/llms.txt", localeTyped),
			},
		},
		openGraph: {
			title: currentTitle,
			description: currentDescription,
			type: "profile",
			locale: localeTyped,
			alternateLocale: locales.filter((loc) => loc !== localeTyped),
			siteName: currentTitle,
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

	return (
		<html lang={localeTyped} dir={direction} suppressHydrationWarning>
			<head>
				{/* The paper is there with the first text, in the theme of the computer. */}
				{["day", "night"].map((time) => (
					<link
						key={time}
						rel="preload"
						as="image"
						href={`/images/paper-${time}.webp`}
						media={`(prefers-color-scheme: ${time === "day" ? "light" : "dark"})`}
						fetchPriority="low"
					/>
				))}
				{latin.first.map((file) => (
					<link
						key={file}
						rel="preload"
						as="font"
						type="font/woff2"
						href={file}
						crossOrigin=""
					/>
				))}
				<style>{latin.css}</style>
				{localeTyped === "zh" ? (
					<>
						<link
							rel="preload"
							as="font"
							type="font/woff2"
							href={firstScreen.song}
							crossOrigin=""
						/>
						<style>{firstScreen.css}</style>
					</>
				) : null}
				{/* The English name in the left column is this picture. */}
				<link
					rel="preload"
					as="image"
					href="/images/laura-english-title.svg"
					crossOrigin=""
				/>
				{localeTyped === "ja" ? (
					<>
						<link
							rel="preload"
							as="font"
							type="font/woff2"
							href={japanese.first}
							crossOrigin=""
						/>
						<style>{japanese.css}</style>
					</>
				) : null}
			</head>
			<body
				className={fontVariables}
				style={{
					...baseVariables,
					...{
						zh: firstScreen.variables,
						ja: japanese.variables,
						en: undefined,
					}[localeTyped],
				}}
			>
				<ForRobots locale={localeTyped} />
				<NextIntlClientProvider locale={localeTyped} messages={messages}>
					<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
						<InteractionSoundProvider>
							<FirstArrival />
							<SiteIcon />
							<FontsAhead text={fontsAhead[localeTyped]} />
							<div className="relative z-10">
								{children}
								<CVFooter className="lg:hidden" showPreferences />
							</div>
							<LanguageHint />
						</InteractionSoundProvider>
					</ThemeProvider>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
