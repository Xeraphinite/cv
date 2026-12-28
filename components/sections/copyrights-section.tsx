"use client";

import { ItemsStack } from "@/components/layout/reading-text";
import { PaperFacts } from "./paper-facts";
import { SectionTitle } from "@/components/ui/section-title";
import { useTranslations } from "next-intl";
import { formatToYearMonth } from "@/lib/date-format";
import { createOwnerNameMatcher } from "./author-name-utils";

interface CopyrightItem {
	title: string;
	year: string;
	status: string;
	country: string;
	holders: string[];
}

interface CopyrightsSectionProps {
	data: CopyrightItem[];
	ownerName?: string;
	ownerEnName?: string;
	ownerAliases?: string[];
}

export function CopyrightsSection({
	data,
	ownerName,
	ownerEnName,
	ownerAliases = [],
}: CopyrightsSectionProps) {
	const t = useTranslations();
	if (!data || data.length === 0) return null;

	const parseDateRank = (value: string) => {
		const normalized = formatToYearMonth(value);
		const match = normalized.match(/^(\d{4})(\d{2})?$/);
		if (!match) return Number.NEGATIVE_INFINITY;
		const year = Number.parseInt(match[1], 10);
		const month = Number.parseInt(match[2] ?? "0", 10);
		return year * 100 + month;
	};

	const sortedItems = [...data]
		.map((item, index) => ({ item, index }))
		.sort((a, b) => {
			const rankDiff = parseDateRank(b.item.year) - parseDateRank(a.item.year);
			if (rankDiff !== 0) return rankDiff;
			return a.index - b.index;
		})
		.map(({ item }) => item);

	const isOwnerAuthor = createOwnerNameMatcher({
		ownerName,
		ownerEnName,
		ownerAliases,
	});

	const formatAuthors = (authors: string[]) =>
		authors.map((author, index) => {
			const isOwner = isOwnerAuthor(author);
			return (
				<span
					key={`${author}-${index}`}
					className={
						isOwner ? "font-bold text-foreground" : "text-foreground/80"
					}
				>
					{author}
					{index < authors.length - 1 && ", "}
				</span>
			);
		});

	const renderYearMonthWithSup = (value: string) => {
		const formatted = formatToYearMonth(value);
		const match = formatted.match(/^(\d{4})\.?(\d{2})$/);
		if (!match) return <>{formatted}</>;
		return (
			<>
				<span>{match[1]}</span>
				<sup className="relative top-[0.04em] ml-0.5 align-super font-semibold text-[0.7em]">
					{match[2]}
				</sup>
			</>
		);
	};

	return (
		<>
			<SectionTitle icon="copyrights">{t("sections.copyrights")}</SectionTitle>

			<ItemsStack>
				{sortedItems.map((copyright, index) => (
					<article
						key={`${copyright.title}-${copyright.year}-${index}`}
						className="cv-paper cv-body text-foreground leading-relaxed"
					>
						<header className="flow-root items-start gap-x-3 gap-y-1.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto]">
							<span className="cv-meta cv-meta-strong cv-locale-sans order-2 float-right ml-4 whitespace-nowrap text-right text-foreground/80 leading-tight sm:float-none sm:ml-0 sm:justify-self-end">
								{renderYearMonthWithSup(copyright.year)}
							</span>
							<hgroup className="order-1 min-w-0 [&>*:not(:last-child)]:mb-0.5">
								<h3 className="cv-locale-sans cv-subtitle">
									{copyright.title}
								</h3>
								{copyright.holders?.length ? (
									<p className="cv-locale-serif cv-text text-foreground/80">
										{formatAuthors(copyright.holders)}
									</p>
								) : null}
								<PaperFacts
									plain
									facts={[copyright.status, copyright.country]}
								/>
							</hgroup>
						</header>
					</article>
				))}
			</ItemsStack>
		</>
	);
}
