"use client";

import { ItemsStack, Silent } from "@/components/layout/reading-text";
import { SectionTitle } from "@/components/ui/section-title";
import { KEPT_IN_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { SkillItemBadge, type SkillItemBadgeData } from "./skill-item-badge";

interface SkillListSectionProps {
	data: {
		skills?: {
			[category: string]: SkillItemBadgeData[];
		};
	};
}

interface SkillRowProps {
	category: string;
	skills: SkillItemBadgeData[];
}

function SkillRow({ category, skills }: SkillRowProps) {
	const comma = /^(zh|ja|yue)/.test(useLocale()) ? "、" : ", ";

	return (
		<div
			className={cn(
				"cv-skill-row grid min-w-0 items-center gap-x-4 sm:grid-cols-[9rem_minmax(0,1fr)]",
				KEPT_IN_READER,
			)}
		>
			<h3 className="cv-locale-sans cv-subtitle text-left">{category}</h3>
			<p className="flex min-w-0 flex-wrap items-center gap-x-4 sm:gap-x-5">
				{skills.map((skill, index) => (
					<span
						key={`${category}-${skill.text}-${index}`}
						className="inline-flex items-center"
					>
						<SkillItemBadge item={skill} />
						{index < skills.length - 1 ? <Silent>{comma}</Silent> : null}
					</span>
				))}
			</p>
		</div>
	);
}

export function SkillListSection({ data }: SkillListSectionProps) {
	const t = useTranslations();

	if (!data || !data.skills || Object.keys(data.skills).length === 0) {
		return null;
	}

	return (
		<>
			<SectionTitle icon="skills">{t("sections.skills")}</SectionTitle>

			<div className={cn("cv-card cv-skills", KEPT_IN_READER)}>
				<ItemsStack>
					{Object.entries(data.skills).map(([category, skills]) => (
						<SkillRow key={category} category={category} skills={skills} />
					))}
				</ItemsStack>
			</div>
		</>
	);
}
