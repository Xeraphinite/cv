"use client";

import { SectionTitle } from "@/components/ui/section-title";
import { useTranslations } from "next-intl";
import type { ModelTexts as ModelTextsData } from "@/lib/types/cv";
import { ModelTexts } from "./model-texts";
import type { SkillItemBadgeData } from "./skill-item-badge";

export function SkillsSection({
	data,
	skills,
}: {
	data?: ModelTextsData;
	skills: SkillItemBadgeData[];
}) {
	const t = useTranslations();

	if (!data?.items.length) return null;

	return (
		<section className="cv-section">
			<SectionTitle icon="skills">{t("sections.skills")}</SectionTitle>
			<ModelTexts data={data} skills={skills} />
		</section>
	);
}
