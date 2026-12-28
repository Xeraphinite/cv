"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
import type { CVData } from "@/lib/types/cv";
import { getResponsiveImageProps } from "@/lib/image-utils";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { NotedLink } from "@/components/ui/tap-card";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
	ContactHoverCard,
	ObfuscatedEmailLabel,
	useContacts,
} from "@/components/sections/contact-card";
import { HeroLocation } from "@/components/sections/hero-location";
import { AnimatedHanziSignature } from "@/components/sections/animated-hanzi-signature";
import { LauraTitle } from "@/components/sections/laura-title";
import { ShareCard } from "@/components/sections/share-card";
import { VoicedName } from "@/components/sections/voice";
import { MarkdownText } from "@/components/ui/markdown-text";
import { DotPortrait } from "@/components/ui/dot-portrait";
import { getFontClass, getTypographyClasses } from "@/lib/utils";

// The strokes are heavy, and only the open photo needs them.
const PhotoWriting = dynamic(() =>
	import("@/components/sections/photo-writing").then(
		(module) => module.PhotoWriting,
	),
);

/** How the names are read aloud, see `public/audio/README.txt`. */
const ENGLISH_NAME = {
	audio: "/audio/name-en.txt",
	reading: "/kəˈjoʊ kiː dʒʌŋ/",
};
const HANZI_NAME = { audio: "/audio/name-zh.txt", readings: ["Zhèng Kè yōu"] };
/** The Japanese reading comes from the Cantonese one, which follows it. */
const KANJI_NAME = {
	audio: "/audio/name-ja.txt /audio/name-yue.txt",
	readings: ["チェン コッ ヤオ", "Zeng⁶ Kok³ Jau⁴"],
};

interface HeroSectionProps {
	data: CVData["hero"];
	locale?: string;
}

function HoverTip({ children, tip }: { children: ReactNode; tip: string }) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>{children}</TooltipTrigger>
			<TooltipContent side="top" align="start">
				<span>{tip}</span>
			</TooltipContent>
		</Tooltip>
	);
}

export function HeroSection({ data, locale }: HeroSectionProps) {
	const t = useTranslations();
	const { resolvedTheme } = useTheme();
	const typographyClasses = getTypographyClasses(locale);
	const fontClass = getFontClass(locale);
	const contacts = useContacts();
	const [portraitCardOpen, setPortraitCardOpen] = useState(false);

	const formatAge = (ageString: string | number) => {
		if (typeof ageString === "string" && ageString.includes("-")) {
			const [year, month] = ageString.split("-");
			const birthDate = new Date(
				Number.parseInt(year, 10),
				Number.parseInt(month, 10) - 1,
			);
			const today = new Date();
			const age = today.getFullYear() - birthDate.getFullYear();
			return `${age} ${t("content.yearsOld")}`;
		}
		return `${ageString} ${t("content.yearsOld")}`;
	};

	const signatureText = (data.furiganaName || data.name).replaceAll("|", "");
	const englishName = data.enName || data.name;
	const avatarSource =
		data.avatar || "/images/placeholders/placeholder-user.jpg";
	const portraitSource = data.portrait || avatarSource;

	return (
		<header className="mb-6 sm:mb-8">
			<div className="cv-card">
				<div className="grid grid-cols-1 gap-6">
					<HoverCard
						open={portraitCardOpen}
						onOpenChange={setPortraitCardOpen}
						openDelay={140}
						closeDelay={120}
					>
						<HoverCardTrigger asChild>
							<button
								type="button"
								className="cv-avatar aspect-square w-full max-w-80"
								aria-label={t("tooltips.hero.avatarShowPhoto")}
								aria-controls="hero-portrait-preview"
								aria-expanded={portraitCardOpen}
								onFocus={() => setPortraitCardOpen(true)}
								onBlur={() => setPortraitCardOpen(false)}
								onClick={() => setPortraitCardOpen(true)}
							>
								<DotPortrait
									src={avatarSource}
									alt={`${data.name} - ${data.enName ?? data.name}`}
								/>
							</button>
						</HoverCardTrigger>
						<HoverCardContent
							id="hero-portrait-preview"
							role="region"
							aria-label={t("tooltips.hero.avatarCardCaption")}
							side="bottom"
							align="start"
							sideOffset={16}
							collisionPadding={20}
							className="cv-avatar-card"
						>
							<figure className="cv-instant-print">
								<div className="cv-instant-image">
									<Image
										src={portraitSource}
										alt={data.name}
										fill
										loading="eager"
										{...getResponsiveImageProps(portraitSource, "300px")}
									/>
								</div>
								<PhotoWriting locale={locale} />
							</figure>
						</HoverCardContent>
					</HoverCard>

					<div className="min-w-0 [&>*:not(:last-child)]:mb-4">
						<div>
							<h1 className="mb-2">
								<VoicedName
									{...(locale === "ja" ? KANJI_NAME : HANZI_NAME)}
									label={signatureText}
									className="cv-voiced--signature"
								>
									<AnimatedHanziSignature
										key={resolvedTheme}
										text={signatureText}
										reading={locale === "ja" ? data.furigana : undefined}
									/>
								</VoicedName>
							</h1>

							<h2 className="cv-hero-english-name text-muted-foreground/85">
								<VoicedName
									audio={ENGLISH_NAME.audio}
									readings={[ENGLISH_NAME.reading]}
									label={englishName}
								>
									<LauraTitle text={englishName} />
								</VoicedName>
							</h2>
						</div>

						{data.description && (
							<MarkdownText
								content={data.description}
								className={`${typographyClasses.body} text-primary/90`}
							/>
						)}

						<TooltipProvider delayDuration={120}>
							<div className="flex flex-col [&>*:not(:last-child)]:mb-3">
								{data.location && <HeroLocation location={data.location} />}

								{contacts.map((contact) => {
									const { platform, href, external } = contact;
									const content = (
										<>
											<div className="relative h-4 w-4">
												<Icon
													icon={contact.iconLine}
													className="absolute inset-0 h-4 w-4 transition-opacity duration-200 group-hover:opacity-0"
												/>
												<Icon
													icon={contact.icon}
													className="absolute inset-0 h-4 w-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
												/>
											</div>
											<span className="break-all">
												{platform === "email" ? (
													<ObfuscatedEmailLabel email={contact.value} />
												) : (
													contact.label
												)}
											</span>
										</>
									);

									return (
										<ContactHoverCard
											key={platform}
											contact={contact}
											side="top"
										>
											{href ? (
												<a
													href={href}
													target={external ? "_blank" : undefined}
													rel={external ? "noopener noreferrer" : undefined}
													className="cv-contact-link group"
												>
													{content}
												</a>
											) : (
												<span
													className="cv-contact-link group"
													tabIndex={0}
													role="note"
												>
													{content}
												</span>
											)}
										</ContactHoverCard>
									);
								})}

								<NotedLink
									href={createLocalizedPath("/cv", locale as Locale)}
									title={t("full.title")}
									note={t("full.description")}
									align="start"
								>
									<Link
										prefetch
										href={createLocalizedPath("/cv", locale as Locale)}
										className="cv-contact-link group"
									>
										<div className="relative h-4 w-4">
											<Icon
												icon="mingcute:document-2-line"
												className="absolute inset-0 h-4 w-4 transition-opacity duration-200 group-hover:opacity-0"
											/>
											<Icon
												icon="mingcute:document-2-fill"
												className="absolute inset-0 h-4 w-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
											/>
										</div>
										<span>{t("full.title")}</span>
									</Link>
								</NotedLink>

								<ShareCard hero={data} />

								{data.age && (
									<HoverTip tip={t("tooltips.hero.age")}>
										<span
											className={`cv-contact-link inline-flex items-center gap-2 ${typographyClasses.meta}`}
										>
											<Icon
												icon="mingcute:calendar-line"
												className="h-4 w-4 text-primary/70"
											/>
											<span className={`font-medium ${fontClass}`}>
												{formatAge(data.age)}
											</span>
										</span>
									</HoverTip>
								)}
							</div>
						</TooltipProvider>
					</div>
				</div>
			</div>
		</header>
	);
}
