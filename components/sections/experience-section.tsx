"use client";

import { useTranslations } from "next-intl";
import { ItemsStack } from "@/components/layout/reading-text";
import { SectionTitle } from "@/components/ui/section-title";
import { KEPT_IN_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";
import { MarkdownText } from "@/components/ui/markdown-text";
import { formatToYearMonth } from "@/lib/date-format";
import { splitLabel } from "./cv-content";
import { LabelledRows } from "./labelled-rows";

interface Experience {
	company: string;
	position: string;
	location?: string;
	startDate: string;
	endDate?: string;
	summary?: string;
	highlights: string[];
}

interface ExperienceSectionProps {
	data: Experience[];
}

export function ExperienceSection({ data }: ExperienceSectionProps) {
	const t = useTranslations();

	const renderYearMonthWithSup = (value: string) => {
		const formatted = formatToYearMonth(value);
		const match = formatted.match(/^(\d{4})\.?(\d{2})$/);
		if (!match) return <>{formatted}</>;
		return (
			<>
				<span>{match[1]}</span>
				<sup className="relative top-[0.04em] ml-0.5 align-super font-semibold text-[0.72em]">
					{match[2]}
				</sup>
			</>
		);
	};

	if (!data || data.length === 0) {
		return null;
	}

	return (
		<>
			<SectionTitle icon="experience">{t("sections.experience")}</SectionTitle>

			<ItemsStack>
				{data.map((experience, index) => (
					<article
						key={`${experience.company}-${experience.position}-${index}`}
						id={`experience-${index + 1}`}
						className="cv-card transition-all duration-300"
					>
						<div
							className={cn(
								"cv-entry grid items-start gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto]",
								KEPT_IN_READER,
							)}
						>
							<p className="cv-meta cv-meta-strong cv-locale-sans order-2 whitespace-nowrap text-foreground/80 leading-tight sm:col-start-2 sm:row-start-1 sm:justify-self-end sm:text-right">
								{renderYearMonthWithSup(experience.startDate)} -{" "}
								{renderYearMonthWithSup(experience.endDate || "Present")}
							</p>
							<hgroup className="order-1 min-w-0 sm:col-start-1 sm:row-start-1">
								<h3 className="cv-locale-sans cv-subtitle mb-1">
									{experience.position}
								</h3>
								<p className="cv-company cv-locale-serif cv-text flex items-start gap-1.5 text-foreground/85">
									<Icon
										icon="mingcute:at-fill"
										aria-hidden="true"
										className="shrink-0"
									/>
									<span>{experience.company}</span>
								</p>
							</hgroup>

							{experience.summary ? (
								<MarkdownText
									content={experience.summary}
									className="cv-text order-3 font-semibold text-foreground sm:col-span-2 [&_a]:font-semibold [&_p]:font-semibold"
								/>
							) : null}
							{experience.highlights?.length ? (
								<LabelledRows rows={experience.highlights.map(splitLabel)} />
							) : null}
						</div>
					</article>
				))}
			</ItemsStack>
		</>
	);
}
