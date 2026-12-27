"use client";

import { SectionTitle } from "@/components/ui/section-title";
import { useTranslations } from "next-intl";
import type { ModelTexts as ModelTextsData } from "@/lib/types/cv";
import { ModelTexts } from "./model-texts";

export function TriviaSection({ data }: { data?: ModelTextsData }) {
	const t = useTranslations();

	if (!data?.items.length) return null;

	return (
		<section className="cv-section">
			<SectionTitle icon="trivia">{t("sections.trivia")}</SectionTitle>
			<ModelTexts data={data} />
		</section>
	);
}
