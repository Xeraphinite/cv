"use client";

import { SectionTitle } from "@/components/ui/section-title";
import { useTranslations } from "next-intl";
import type { ModelTexts as ModelTextsData } from "@/lib/types/cv";
import { ModelTexts } from "./model-texts";

/** What the owner is making now. The finished projects are on the CV page. */
export function ProjectSection({ data }: { data: ModelTextsData }) {
	const t = useTranslations("sections");

	return (
		<>
			<SectionTitle icon="project">{t("project")}</SectionTitle>
			<ModelTexts data={data} />
		</>
	);
}
