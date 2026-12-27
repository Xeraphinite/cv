"use client";

import { useState, type ReactNode } from "react";
import { CardCaption } from "@/components/ui/card-caption";
import { Icon } from "@/components/ui/icon";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import Image from "next/image";
import Link from "next/link";
import { cvPdfPath, cvPreviewPath } from "@/lib/config/app-config";
import type { Locale } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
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
import { MarkdownText } from "@/components/ui/markdown-text";
import { PaperTextureImage } from "@/components/ui/paper-texture-image";
import { getFontClass, getTypographyClasses } from "@/lib/utils";

interface HeroSectionProps {
	data: {
		name: string;
		enName?: string;
		furiganaName?: string;
		furigana?: string;
		avatar: string;
		portrait?: string;
		location: string;
		age: string | number;
		position?: string;
		bio?: string;
		description?: string;
	};
	locale?: string;
	lastUpdated?: string;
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

export function HeroSection({ data, locale, lastUpdated }: HeroSectionProps) {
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
	const pdfFileName = `${data.name.replace(/\s+/g, "_")}_CV_${locale ?? "en"}.pdf`;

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
								className="cv-avatar aspect-square w-full max-w-80 sm:max-w-72 lg:max-w-none"
								aria-label={t("tooltips.hero.avatarShowPhoto")}
								aria-controls="hero-portrait-preview"
								aria-expanded={portraitCardOpen}
								onFocus={() => setPortraitCardOpen(true)}
								onBlur={() => setPortraitCardOpen(false)}
								onClick={() => setPortraitCardOpen(true)}
							>
								<PaperTextureImage
									src={avatarSource}
									alt={`${data.name} - ${data.enName ?? data.name}`}
									className="h-full w-full"
									priority
									{...getResponsiveImageProps(
										avatarSource,
										"(max-width: 639px) 320px, (max-width: 1023px) 288px, 320px",
									)}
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
								<figcaption className="cv-locale-serif">
									{t("tooltips.hero.avatarCardCaption")}
								</figcaption>
							</figure>
						</HoverCardContent>
					</HoverCard>

					<div className="min-w-0 [&>*:not(:last-child)]:mb-4">
						<div>
							<h1 className="mb-2">
								<AnimatedHanziSignature
									key={resolvedTheme}
									text={signatureText}
									reading={locale === "ja" ? data.furigana : undefined}
								/>
							</h1>

							<h2 className="cv-hero-english-name text-muted-foreground/85">
								<LauraTitle text={englishName} />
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
								{data.location && (
									<HeroLocation location={data.location} locale={locale} />
								)}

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

								<HoverCard openDelay={140} closeDelay={100}>
									<HoverCardTrigger asChild>
										<a
											href={cvPdfPath(locale, lastUpdated)}
											download={pdfFileName}
											aria-label={t("tooltips.hero.downloadPdf")}
											className="cv-contact-link group"
										>
											<div className="relative h-4 w-4">
												<Icon
													icon="mingcute:pdf-line"
													className="absolute inset-0 h-4 w-4 transition-opacity duration-200 group-hover:opacity-0"
												/>
												<Icon
													icon="mingcute:pdf-fill"
													className="absolute inset-0 h-4 w-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
												/>
											</div>
											<span>PDF</span>
										</a>
									</HoverCardTrigger>
									<HoverCardContent
										side="top"
										align="start"
										sideOffset={10}
										collisionPadding={16}
										className="cv-hover-card"
										link={{
											href: cvPdfPath(locale, lastUpdated),
											download: pdfFileName,
										}}
									>
										{/* The build writes this image, so skip the image optimizer. */}
										<Image
											className="cv-hover-card-picture"
											src={cvPreviewPath(locale, lastUpdated)}
											alt=""
											width={640}
											height={905}
											unoptimized
										/>
										<CardCaption
											title={t("tooltips.hero.downloadPdf")}
											icon="mingcute:download-2-line"
										/>
									</HoverCardContent>
								</HoverCard>

								<NotedLink
									href={createLocalizedPath("/full", locale as Locale)}
									title={t("full.title")}
									note={t("full.description")}
									align="start"
								>
									<Link
										prefetch={false}
										href={createLocalizedPath("/full", locale as Locale)}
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
