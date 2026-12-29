import { useLocale } from "next-intl";
import { LinkPreview } from "@/components/ui/link-preview";
import { LinkSign } from "@/components/ui/link-sign";
import { Silent } from "@/components/layout/reading-text";
import { formatToYearDotMonth } from "@/lib/date-format";
import { cn } from "@/lib/utils";

/**
 * What kind of paper it is, in the margin when there is one. The commas are
 * text and not styles, so that they also stand in Safari's Reader.
 */
export function PaperFacts({
	facts,
	doi,
	date,
	plain,
}: {
	facts: string[];
	doi?: string;
	/** Closes the line where the layout does not show the date beside it. */
	date?: string;
	/** Always part of the column, on phones too. */
	plain?: boolean;
}) {
	const comma = /^(zh|ja|yue)/.test(useLocale()) ? "、" : ", ";
	const items = [
		...facts.map((fact) => ({ key: fact, content: fact })),
		...(doi
			? [
					{
						key: "doi",
						content: (
							<LinkPreview href={`https://doi.org/${doi}`} title={doi}>
								<a
									href={`https://doi.org/${doi}`}
									target="_blank"
									rel="noopener noreferrer"
									className="cv-word whitespace-nowrap no-underline hover:no-underline"
								>
									<LinkSign href={`https://doi.org/${doi}`} />
									DOI
								</a>
							</LinkPreview>
						),
					},
				]
			: []),
	];

	return (
		<p
			className={cn(
				"cv-paper-facts cv-locale-sans",
				plain && "cv-paper-facts--plain",
			)}
		>
			{items.map(({ key, content }, index) => (
				<span key={key}>
					{content}
					{index < items.length - 1 ? (
						<span className="cv-fact-comma">{comma}</span>
					) : null}
				</span>
			))}
			{date ? <Silent>{comma + formatToYearDotMonth(date)}</Silent> : null}
		</p>
	);
}
