import { Silent } from "@/components/layout/reading-text";
import { formatToYearDotMonth } from "@/lib/date-format";

/**
 * A month as 2026 with a small raised 06. The point between them is text, so
 * that a copy and Safari's Reader, which know no styles, have 2026.06.
 */
export function YearMonth({ value }: { value: string }) {
	const text = formatToYearDotMonth(value);
	const [, year, month] = text.match(/^(\d{4})\.(\d{2})$/) ?? [];
	if (!month) return text;
	return (
		<time dateTime={`${year}-${month}`}>
			{year}
			<Silent>.</Silent>
			<span className="cv-month">{month}</span>
		</time>
	);
}
