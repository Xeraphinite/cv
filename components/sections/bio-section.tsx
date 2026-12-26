"use client";

import type { MDXComponents } from "mdx/types.js";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icon";
import { MarkdownText } from "@/components/ui/markdown-text";
import { BioMark } from "./bio-mark";
import { HandName } from "./hand-name";
import { SideNote } from "./side-note";
import { SpokenName } from "./spoken-name";

interface BioSectionProps {
	bio?: string;
}

const BIO_MDX_COMPONENTS: MDXComponents = {
	BioMark,
	HandName,
	SideNote,
	SpokenName,
};

const LINK_SIGNS = {
	"github.com": "mingcute:github-fill",
	"scholar.google.com": "academicons:google-scholar",
	"bsky.app": "mingcute:bluesky-social-fill",
	mailto: "mingcute:mail-fill",
};

export function BioSection({ bio }: BioSectionProps) {
	const t = useTranslations();

	if (!bio?.trim()) return null;

	return (
		<section className="cv-section">
			<h2 className="cv-section-title">
				<Icon
					icon="mingcute:user-3-fill"
					className="mr-3 inline-block size-[1em] align-[-0.12em] text-primary"
				/>
				{t("navigation.about")}
			</h2>

			<div className="cv-body text-foreground leading-relaxed">
				<MarkdownText
					className="[&_p]:text-lg"
					content={bio}
					linkSigns={LINK_SIGNS}
					mdxComponents={BIO_MDX_COMPONENTS}
				/>
			</div>
		</section>
	);
}
