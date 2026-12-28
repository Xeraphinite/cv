"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { agoOf } from "@/lib/ago";
import { LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";

/** Below "the end": when the page was last updated. */
export function Colophon({ lastUpdated }: { lastUpdated: string }) {
	const t = useTranslations("colophon");
	const locale = useLocale();
	const [now, setNow] = useState<number>();

	useEffect(() => {
		setNow(Date.now());
		const interval = window.setInterval(() => setNow(Date.now()), 60_000);
		return () => window.clearInterval(interval);
	}, []);

	return (
		<p className={cn(LEFT_OUT_OF_READER, "cv-colophon")}>
			{t.rich("updated", {
				// The server does not know what time it is for the reader.
				when: now
					? agoOf((now - Date.parse(lastUpdated)) / 60_000, locale)
					: `${lastUpdated.slice(0, 10)}${/^(zh|yue)/.test(locale) ? " " : ""}`,
				time: (when) => <time dateTime={lastUpdated}>{when}</time>,
			})}
		</p>
	);
}
