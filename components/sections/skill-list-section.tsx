"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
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
	return (
		<div className="cv-skill-row grid min-w-0 items-center gap-x-5 sm:grid-cols-[10rem_minmax(0,1fr)]">
			<h3 className="cv-locale-sans cv-subtitle text-left">{category}</h3>
			<div className="flex min-w-0 flex-wrap items-center gap-x-4 sm:gap-x-5">
				{skills.map((skill, index) => (
					<SkillItemBadge
						key={`${category}-${skill.text}-${index}`}
						item={skill}
						inIndex
					/>
				))}
			</div>
		</div>
	);
}

export function SkillListSection({ data }: SkillListSectionProps) {
	const t = useTranslations();

	if (!data || !data.skills || Object.keys(data.skills).length === 0) {
		return null;
	}

	return (
		<section className="cv-section">
			<h2 className="cv-section-title">
				<Icon
					icon="mingcute:flashlight-fill"
					className="mr-3 inline-block align-[-0.12em] text-primary"
				/>
				{t("sections.skills")}
			</h2>

			<div className="cv-card cv-skills">
				<div className="cv-items-stack">
					{Object.entries(data.skills).map(([category, skills]) => (
						<SkillRow key={category} category={category} skills={skills} />
					))}
				</div>
			</div>
		</section>
	);
}
