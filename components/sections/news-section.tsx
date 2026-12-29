"use client";

import { useTranslations } from "next-intl";
import { ItemsStack } from "@/components/layout/reading-text";
import { SectionTitle } from "@/components/ui/section-title";
import { MarkdownText } from "@/components/ui/markdown-text";
import { YearMonth } from "@/components/ui/year-month";

interface NewsItem {
	title: string;
	outlet: string;
	date: string;
	summary?: string;
	url?: string;
}

interface NewsSectionProps {
	data: NewsItem[];
}

export function NewsSection({ data }: NewsSectionProps) {
	const t = useTranslations();

	if (!data || data.length === 0) {
		return null;
	}

	const parseNewsDate = (value: string): number => {
		const match = value.trim().match(/^(\d{4})(?:[.\-/](\d{1,2}))?/);
		if (!match) {
			return Number.NEGATIVE_INFINITY;
		}
		const year = Number.parseInt(match[1], 10);
		const month = match[2] ? Number.parseInt(match[2], 10) : 0;
		return year * 100 + month;
	};

	const sortedItems = [...data]
		.map((item, index) => ({ item, index }))
		.sort((a, b) => {
			const rankDiff = parseNewsDate(b.item.date) - parseNewsDate(a.item.date);
			if (rankDiff !== 0) {
				return rankDiff;
			}
			return a.index - b.index;
		})
		.map(({ item }) => item);

	return (
		<>
			<SectionTitle icon="news">{t("sections.news")}</SectionTitle>

			<ItemsStack>
				{sortedItems.map((item, index) => (
					<article
						key={`${item.title}-${index}`}
						className="cv-body text-foreground leading-relaxed"
					>
						{/* On a phone the date follows the last word, as in the papers. */}
						<p className="items-start gap-x-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto]">
							<MarkdownText
								content={item.summary || item.title || item.outlet}
								className="text-foreground/90 text-lg"
								inline
							/>
							{/* Tied to the last word, so that it never stands alone. */}
							<span className="cv-locale-sans whitespace-nowrap font-bold text-foreground/80 text-sm max-sm:tabular-nums sm:text-base">
								{"\u00a0"}
								<span className="max-sm:ms-1">
									<YearMonth value={item.date} />
								</span>
							</span>
						</p>
					</article>
				))}
			</ItemsStack>
		</>
	);
}
