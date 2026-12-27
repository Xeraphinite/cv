import { MarkdownText } from "@/components/ui/markdown-text";

/** Labels in one column and their texts in the next. */
export function LabelledRows({
	rows,
}: {
	rows: { label?: string; text: string }[];
}) {
	return (
		<ul className="cv-rows order-last col-span-2">
			{rows.map(({ label, text }) => (
				<li key={text}>
					{label ? <span className="cv-locale-sans">{label}</span> : null}
					<MarkdownText
						content={text}
						className="cv-body text-base text-foreground/80"
						inline
					/>
				</li>
			))}
		</ul>
	);
}
