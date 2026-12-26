"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import type { ModelTexts as ModelTextsData } from "@/lib/types/cv";
import { ModelTexts } from "./model-texts";

export function TriviaSection({ data }: { data?: ModelTextsData }) {
	const t = useTranslations();

	if (!data?.items.length) return null;

	return (
		<section className="cv-section">
			<h2 className="cv-section-title">
				<Icon
					icon="mingcute:question-fill"
					className="mr-3 inline-block size-[1em] align-[-0.12em] text-primary"
				/>
				{t("sections.trivia")}
			</h2>
			<ModelTexts data={data} />
		</section>
	);
}
