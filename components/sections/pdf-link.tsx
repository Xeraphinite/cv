"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { CardCaption } from "@/components/ui/card-caption";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { FillIcon } from "@/components/ui/fill-icon";
import { cvPdfPath, cvPreviewPath } from "@/lib/config/app-config";

/** The CV as a file. Its card shows the first page. */
export function PdfLink({
	name,
	locale,
	lastUpdated,
}: {
	name: string;
	locale: string;
	lastUpdated?: string;
}) {
	const t = useTranslations("tooltips.hero");
	const link = {
		href: cvPdfPath(locale, lastUpdated),
		download: `${name.replace(/\s+/g, "_")}_CV_${locale}.pdf`,
	};

	return (
		<HoverCard openDelay={140} closeDelay={100}>
			<HoverCardTrigger asChild>
				<a {...link} className="cv-contact-link cv-locale-serif group">
					<FillIcon line="mingcute:pdf-line" fill="mingcute:pdf-fill" />
					<span>{t("downloadPdf")}</span>
				</a>
			</HoverCardTrigger>
			<HoverCardContent
				side="bottom"
				align="start"
				sideOffset={10}
				collisionPadding={16}
				className="cv-hover-card"
				link={link}
			>
				{/* The build writes this image, so skip the image optimizer. */}
				<Image
					className="cv-hover-card-picture"
					src={cvPreviewPath(locale, lastUpdated)}
					alt=""
					width={640}
					height={905}
					unoptimized
				/>
				<CardCaption title={t("downloadPdf")} icon="mingcute:download-2-line" />
			</HoverCardContent>
		</HoverCard>
	);
}
