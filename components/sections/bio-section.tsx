"use client";

import type { MDXComponents } from "mdx/types.js";
import { useTranslations } from "next-intl";
import { SectionTitle } from "@/components/ui/section-title";
import { MarkdownText } from "@/components/ui/markdown-text";
import { BioMark } from "./bio-mark";
import { ContactPreview } from "./contact-card";
import { scholarFillIcon } from "./contact-icons";
import { Flag } from "./flag";
import { HandName } from "./hand-name";
import { SideNote } from "./side-note";
import { SpokenName } from "./spoken-name";

interface BioSectionProps {
	bio?: string;
}

const BIO_MDX_COMPONENTS: MDXComponents = {
	BioMark,
	Flag,
	HandName,
	SideNote,
	SpokenName,
};

const LINK_SIGNS = {
	"github.com": "mingcute:github-fill",
	"scholar.google.com": scholarFillIcon,
	"bsky.app": "mingcute:bluesky-social-fill",
	mailto: "mingcute:mail-fill",
};

export function BioSection({ bio }: BioSectionProps) {
	const t = useTranslations();

	if (!bio?.trim()) return null;

	return (
		<section className="cv-section">
			<SectionTitle icon="about">{t("navigation.about")}</SectionTitle>

			<div className="cv-body text-foreground leading-relaxed">
				<MarkdownText
					className="[&_p]:text-lg"
					content={bio}
					linkSigns={LINK_SIGNS}
					linkCard={ContactPreview}
					mdxComponents={BIO_MDX_COMPONENTS}
				/>
			</div>
		</section>
	);
}
