"use client";

import { ItemsStack } from "@/components/layout/reading-text";
import { SectionTitle } from "@/components/ui/section-title";
import { KEPT_IN_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";
import { useTranslations } from "next-intl";
import { formatToYearMonth } from "@/lib/date-format";
import type { EducationItem, EducationSectionConfig } from "@/lib/types/cv";
import { detailsOf } from "./cv-content";
import { LabelledRows } from "./labelled-rows";

interface EducationSectionProps {
	data: EducationItem[];
	config?: EducationSectionConfig;
}

const EXPECTED_FALLBACK_TOKENS = [
	"expected",
	"预计",
	"預計",
	"予定",
	"예정",
] as const;

export function EducationSection({ data, config }: EducationSectionProps) {
	const tSection = useTranslations("sections");
	const tLabel = useTranslations("labels");
	const splitExpectedLine = config?.splitExpectedLine ?? true;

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

	if (!data || data.length === 0) return null;

	const normalizeExpectedToken = (value: string) => value.trim().toLowerCase();

	const splitExpectedLabel = (
		value: string,
	): { main: string; expected?: string } => {
		if (!splitExpectedLine) {
			return { main: value.trim() };
		}

		const trimmed = value.trim();
		const match = trimmed.match(
			/^(.*?)[\s\u3000]*([\(（])\s*(.+?)\s*([\)）])$/,
		);
		if (!match) return { main: trimmed };

		const rawExpectedToken = normalizeExpectedToken(match[3]);
		const localizedExpectedToken = normalizeExpectedToken(tLabel("expected"));
		const expectedTokens = new Set<string>([
			localizedExpectedToken,
			...EXPECTED_FALLBACK_TOKENS,
		]);

		if (!expectedTokens.has(rawExpectedToken)) {
			return { main: trimmed };
		}

		return { main: match[1].trim(), expected: tLabel("expectedNote") };
	};

	return (
		<>
			<SectionTitle icon="education">{tSection("education")}</SectionTitle>

			<ItemsStack>
				{data.map((education, index) => {
					const endDateParts = splitExpectedLabel(education.endDate);
					return (
						<article
							key={`${education.institution}-${education.degree}-${index}`}
							className="cv-card transition-all duration-300"
						>
							<div
								className={cn(
									"cv-entry grid items-start gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_auto] md:gap-y-1",
									KEPT_IN_READER,
								)}
							>
								<p className="cv-meta cv-meta-strong cv-locale-sans order-2 text-foreground/80 leading-tight sm:justify-self-end sm:text-right">
									<span className="whitespace-nowrap sm:block">
										{renderYearMonthWithSup(education.startDate)}
										<span className="mx-1">-</span>
										{renderYearMonthWithSup(endDateParts.main)}
									</span>
									{endDateParts.expected ? (
										<span className="cv-date-note whitespace-nowrap sm:block">
											{endDateParts.expected}
										</span>
									) : null}
								</p>
								<header className="order-1 min-w-0 [&>*:not(:last-child)]:mb-1.5 md:[&>*:not(:last-child)]:mb-1">
									{/* Institution and Degree */}
									<hgroup>
										<h3 className="cv-locale-sans cv-subtitle mb-1">
											{education.institution}
										</h3>
										<p className="cv-body font-medium">
											{tLabel("degree", {
												degree: education.degree,
												area: education.area,
											})}
										</p>
									</hgroup>

									{education.supervisor && (
										<p className="cv-meta flex items-center gap-2">
											<Icon icon="mingcute:user-3-line" className="h-4 w-4" />
											<span>
												{tLabel("supervisor")}: {education.supervisor}
											</span>
										</p>
									)}
								</header>
								{education.highlights?.length ? (
									<LabelledRows rows={detailsOf(education.highlights)} />
								) : null}
							</div>
						</article>
					);
				})}
			</ItemsStack>
		</>
	);
}
