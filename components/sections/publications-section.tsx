"use client";

import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { ItemsStack, Silent } from "@/components/layout/reading-text";
import { SectionTitle } from "@/components/ui/section-title";
import { KEPT_IN_READER, LEFT_OUT_OF_READER } from "@/lib/reader";
import { PaperFacts } from "./paper-facts";
import { DotModel, isSceneName } from "@/components/ui/dot-model";
import { Icon } from "@/components/ui/icon";
import { LinkPreview } from "@/components/ui/link-preview";
import { MarkdownText } from "@/components/ui/markdown-text";
import { PaperTextureImage } from "@/components/ui/paper-texture-image";
import { formatToYearMonth } from "@/lib/date-format";
import type { SceneName } from "@/lib/dot-model";
import { cn } from "@/lib/utils";
import { createOwnerNameMatcher } from "./author-name-utils";

// Improved type definitions
interface Publication {
	title: string;
	authors: string[];
	year?: string;
	type: string;
	status: string;
	highlight?: boolean;
	involved?: boolean;
	journal?: string;
	publishedIn?: string;
	venueShort?: string;
	doi?: string;
	url?: string;
	indexing?: string[];
	metadata?: string[];
	impactFactor?: number;
	abstract?: string;
	pages?: string;
	volume?: string;
	issue?: string;
	image?: string;
	imageAlt?: string;
	model?: string;
}

interface PublicationsSectionProps {
	data: Publication[];
	ownerName?: string;
	ownerEnName?: string;
	ownerAliases?: string[];
	/** Text only, for the CV page. */
	plain?: boolean;
}

/** More names than this take a third line on a phone. */
const MANY_AUTHORS = 4;

function containsMarkdownLink(content: string): boolean {
	return (
		/\[[^\]]+\]\((?:https?:\/\/|\/)[^)]+\)/.test(content) ||
		/<a\s/i.test(content)
	);
}

/** Spectral draws hairline brackets in bold italic, so set them upright. */
function uprightBrackets(venue: string) {
	return venue.split(/([()])/).map((part, index) =>
		part === "(" || part === ")" ? (
			<span key={`${index}${part}`} className="not-italic">
				{part}
			</span>
		) : (
			// The year of a meeting stays with its name.
			part.replace(/ (?=\d{4}\b)/g, "\u00a0")
		),
	);
}

export function PublicationsSection({
	data,
	ownerName,
	ownerEnName,
	ownerAliases = [],
	plain = false,
}: PublicationsSectionProps) {
	const t = useTranslations();
	const hasModel = (
		publication: Publication,
	): publication is Publication & { model: SceneName } =>
		!plain && isSceneName(publication.model);

	if (!data || data.length === 0) {
		return null;
	}

	const parsePublicationYear = (value?: string): number => {
		if (!value) {
			return Number.NEGATIVE_INFINITY;
		}
		const year = Number.parseInt(value, 10);
		return Number.isFinite(year) ? year : Number.NEGATIVE_INFINITY;
	};

	const sortedItems = [...data]
		.map((item, index) => ({ item, index }))
		.sort((a, b) => {
			const rankDiff =
				parsePublicationYear(b.item.year) - parsePublicationYear(a.item.year);
			if (rankDiff !== 0) {
				return rankDiff;
			}
			return a.index - b.index;
		})
		.map(({ item }) => item);

	const isOwnerAuthor = createOwnerNameMatcher({
		ownerName,
		ownerEnName,
		ownerAliases,
	});

	/**
	 * Full names, as in the paper. On a phone a long list keeps the two first, the
	 * owner and the last, and the card behind the title has them all.
	 */
	const formatAuthors = (authors: string[]) => {
		const isKept = (author: string, index: number) =>
			plain ||
			authors.length <= MANY_AUTHORS ||
			index < 2 ||
			index === authors.length - 1 ||
			isOwnerAuthor(author);

		return authors.map((author, index) => {
			const kept = isKept(author, index);
			const startsGap = !kept && isKept(authors[index - 1], index - 1);

			return (
				<Fragment key={author}>
					{/* The Chinese face would lift the dots to the middle of the line. */}
					{startsGap ? (
						<span className="font-en-serif sm:hidden">… </span>
					) : null}
					<span
						className={cn(
							"whitespace-nowrap",
							isOwnerAuthor(author)
								? "font-bold text-foreground"
								: "text-foreground/80",
							!kept && "max-sm:hidden",
						)}
					>
						{author}
						{index < authors.length - 1 && ","}
					</span>{" "}
				</Fragment>
			);
		});
	};

	const getPublicationMeta = (publication: Publication) => {
		const venue = publication.journal || publication.publishedIn || "";
		const details: string[] = [];
		if (publication.volume) {
			details.push(`Vol. ${publication.volume}`);
		}
		if (publication.issue) {
			details.push(`No. ${publication.issue}`);
		}
		if (publication.pages) {
			details.push(`pp. ${publication.pages}`);
		}
		return { venue, details };
	};

	const getPublicationFacts = (publication: Publication) => [
		publication.type,
		...(publication.indexing ?? []).map((value) => value.replace("-", " ")),
		...(publication.metadata ?? []).map((value) =>
			value.replace(
				/^Acceptance Rate:\s*/i,
				() => `${t("publications.acceptanceRate")} `,
			),
		),
		...(publication.impactFactor ? [`IF ${publication.impactFactor}`] : []),
	];

	return (
		<>
			<SectionTitle icon="publications">
				{t("sections.publications")}
			</SectionTitle>

			<ItemsStack>
				{sortedItems.map((publication, index) => (
					<article
						key={`${publication.title}-${index}`}
						className="cv-paper cv-body text-foreground leading-relaxed"
					>
						<div
							className={cn(
								KEPT_IN_READER,
								hasModel(publication)
									? "sm:grid sm:grid-cols-[7rem_minmax(0,1fr)] sm:items-center sm:gap-x-4"
									: !plain && publication.image
										? "grid grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-stretch sm:gap-4"
										: undefined,
							)}
						>
							{hasModel(publication) ? (
								<DotModel
									scene={publication.model}
									className="cv-model--paper"
								/>
							) : !plain && publication.image ? (
								<>
									<div
										className="flex size-10 items-center justify-center rounded-lg text-primary sm:hidden"
										aria-hidden="true"
									>
										<Icon icon="mingcute:document-2-fill" className="size-6" />
									</div>
									<PaperTextureImage
										src={publication.image}
										alt={publication.imageAlt || publication.title}
										sizes="144px"
										className="relative hidden h-[calc(100%-0.5rem)] self-center rounded-lg sm:block"
									/>
								</>
							) : null}

							<header className="min-w-0 items-start gap-x-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto]">
								<span
									className={cn(
										LEFT_OUT_OF_READER,
										"cv-locale-sans cv-text hidden whitespace-nowrap font-bold text-foreground/80 tabular-nums sm:order-2 sm:inline sm:justify-self-end",
									)}
								>
									{formatToYearMonth(publication.year)}
								</span>

								<hgroup className="min-w-0 sm:order-1 [&>*:not(:last-child)]:mb-0.5">
									<h3 className="text-pretty text-lg leading-tight">
										{publication.url &&
										!containsMarkdownLink(publication.title) ? (
											<LinkPreview href={publication.url}>
												<a
													href={publication.url}
													target="_blank"
													rel="noopener noreferrer"
													className="no-underline hover:no-underline"
												>
													<MarkdownText
														content={publication.title}
														className="cv-locale-sans inline font-semibold"
														inline
													/>
													<span
														className="cv-inline-icon inline-url-link-icon"
														aria-hidden="true"
													>
														<Icon icon="mingcute:arrow-right-up-fill" />
													</span>
												</a>
											</LinkPreview>
										) : (
											<MarkdownText content={publication.title} inline />
										)}
									</h3>

									{publication.authors?.length ? (
										<p className="cv-text text-foreground/80">
											{formatAuthors(publication.authors)}
										</p>
									) : null}

									{(() => {
										const { venue, details } = getPublicationMeta(publication);

										if (!venue && details.length === 0) {
											return null;
										}

										return (
											<p className="cv-inline-meta cv-text text-foreground/80">
												{venue ? (
													<cite
														lang="en"
														className="cv-publication-venue font-bold text-foreground"
													>
														{publication.venueShort ? (
															<>
																<span className="sm:hidden">
																	{publication.venueShort}
																</span>
																<span className="max-sm:hidden">
																	{uprightBrackets(venue)}
																</span>
															</>
														) : (
															uprightBrackets(venue)
														)}
													</cite>
												) : null}{" "}
												{details.map((detail) => (
													<Fragment key={detail}>
														<span className="whitespace-nowrap">
															{detail}
														</span>{" "}
													</Fragment>
												))}
												<span className="cv-locale-sans font-bold text-sm tabular-nums sm:hidden">
													{formatToYearMonth(publication.year)}
												</span>
												<Silent className="max-sm:hidden">
													{formatToYearMonth(publication.year)}
												</Silent>
											</p>
										);
									})()}

									<PaperFacts
										plain={plain}
										facts={getPublicationFacts(publication)}
										doi={publication.doi}
									/>
								</hgroup>
							</header>
						</div>
					</article>
				))}
			</ItemsStack>
		</>
	);
}
