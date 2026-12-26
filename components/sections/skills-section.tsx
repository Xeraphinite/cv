"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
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
			<h2 className="cv-section-title">
				<Icon
					icon="mingcute:flashlight-fill"
					className="mr-3 inline-block align-[-0.12em] text-primary"
				/>
				{t("sections.skills")}
			</h2>
			<ModelTexts data={data} skills={skills} />
		</section>
	);
}
