"use client";

import { useLocale, useTranslations } from "next-intl";
import { Fragment } from "react";
import { ItemsStack, Silent } from "@/components/layout/reading-text";
import { SectionTitle } from "@/components/ui/section-title";
import { MarkdownText } from "@/components/ui/markdown-text";
import { YearMonth } from "@/components/ui/year-month";
import { formatToYearDotMonth, splitDateRange } from "@/lib/date-format";
import { LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";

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
	const comma = /^(zh|ja|yue)/.test(useLocale()) ? "，" : ", ";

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
							<p
								className={cn(
									LEFT_OUT_OF_READER,
									"cv-meta cv-meta-strong cv-locale-sans order-2 float-right ml-4 text-right text-foreground/80 leading-tight sm:float-none sm:ml-0 sm:justify-self-end",
								)}
							>
								{splitDateRange(award.date).map((date, end) => (
									<Fragment key={date}>
										{end ? " - " : null}
										<YearMonth value={date} />
									</Fragment>
								))}
							</p>
							<hgroup className="order-1 min-w-0 [&>*:not(:last-child)]:mb-1.5 md:[&>*:not(:last-child)]:mb-1">
								<h3 className="cv-locale-sans cv-subtitle">{award.name}</h3>
								<p className="cv-locale-serif cv-text text-foreground/80 leading-[1.45]">
									{award.institute}
									<Silent>
										{comma +
											splitDateRange(award.date)
												.map(formatToYearDotMonth)
												.join(" - ")}
									</Silent>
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
