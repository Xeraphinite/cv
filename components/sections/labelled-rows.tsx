import { useLocale } from "next-intl";
import { Silent } from "@/components/layout/reading-text";
import { MarkdownText } from "@/components/ui/markdown-text";

/** Labels in one column and their texts in the next. */
export function LabelledRows({
	rows,
}: {
	rows: { label?: string; text: string }[];
}) {
	const colon = /^(zh|ja|yue)/.test(useLocale()) ? "：" : ": ";

	return (
		<ul className="cv-rows order-last sm:col-span-2">
			{rows.map(({ label, text }) => (
				<li key={text}>
					{label ? (
						<span className="cv-locale-sans">
							{label}
							<Silent>{colon}</Silent>
						</span>
					) : null}
					<MarkdownText
						content={text}
						className="cv-body cv-text text-foreground/80"
						inline
					/>
				</li>
			))}
		</ul>
	);
}
