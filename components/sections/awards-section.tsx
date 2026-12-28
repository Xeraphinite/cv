"use client";

import { useTranslations } from "next-intl";
import { ItemsStack } from "@/components/layout/reading-text";
import { SectionTitle } from "@/components/ui/section-title";
import { MarkdownText } from "@/components/ui/markdown-text";
import { formatToYearMonth } from "@/lib/date-format";

interface AwardItem {
	name: string;
	institute: string;
	date: string;
	description?: string;
}

interface AwardsSectionProps {
	data: AwardItem[];
}

export function AwardsSection({ data }: AwardsSectionProps) {
	const t = useTranslations();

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

	const renderAwardDate = (value: string) => {
		const trimmed = value.trim();
		const rangeMatch = trimmed.match(
			/^(\d{4}(?:[./-]\d{1,2})?)\s*[-–—~〜]\s*(\d{4}(?:[./-]\d{1,2})?|present|current|至今|現在|현재)$/i,
		);
		if (!rangeMatch) {
			return renderYearMonthWithSup(trimmed);
		}
		return (
			<>
				{renderYearMonthWithSup(rangeMatch[1])} -{" "}
				{renderYearMonthWithSup(rangeMatch[2])}
			</>
		);
	};

	if (!data || data.length === 0) return null;

	return (
		<>
			<SectionTitle icon="awards">{t("sections.awards")}</SectionTitle>

			<ItemsStack>
				{data.map((award, index) => (
					<article
						key={`${award.name}-${award.institute}-${index}`}
						className="cv-card transition-all duration-300"
					>
						<header className="flow-root items-start gap-x-4 gap-y-1.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] md:gap-y-1">
							<p className="cv-meta cv-meta-strong cv-locale-sans order-2 float-right ml-4 text-right text-foreground/80 leading-tight sm:float-none sm:ml-0 sm:justify-self-end">
								{renderAwardDate(award.date)}
							</p>
							<hgroup className="order-1 min-w-0 [&>*:not(:last-child)]:mb-1.5 md:[&>*:not(:last-child)]:mb-1">
								<h3 className="cv-locale-sans cv-subtitle">{award.name}</h3>
								<p className="cv-locale-serif cv-text text-foreground/80 leading-[1.45]">
									{award.institute}
								</p>
								{award.description ? (
									<p className="cv-body cv-text text-foreground/80">
										<MarkdownText content={award.description} inline />
									</p>
								) : null}
							</hgroup>
						</header>
					</article>
				))}
			</ItemsStack>
		</>
	);
}
