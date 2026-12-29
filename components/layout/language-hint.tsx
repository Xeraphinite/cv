"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { type Locale, localeFlags } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
import languageHint from "@/lib/language-hint.json";
import { preferredLocale } from "@/lib/preferred-locale";

const STORAGE_KEY = "cv-language-hint";
/** Long enough to see the page before anything is laid on it. */
const DELAY_MS = 1200;

/**
 * On a first visit, a slip of paper that offers the page in the language the
 * browser asks for, and written in that language. It is shown once, and nothing
 * is sent anywhere.
 */
export function LanguageHint() {
	const locale = useLocale();
	const pathname = usePathname();
	const [offered, setOffered] = useState<Locale>();

	useEffect(() => {
		// The desk of the message wall is in Chinese only.
		if (pathname.endsWith("/desk")) return;
		try {
			if (localStorage.getItem(STORAGE_KEY)) return;
		} catch {
			// Without storage it would come back on every page.
			return;
		}
		const timer = window.setTimeout(() => {
			localStorage.setItem(STORAGE_KEY, "seen");
			const wanted = preferredLocale(
				navigator.languages,
				Intl.DateTimeFormat().resolvedOptions().timeZone,
			);
			if (wanted && wanted !== locale) setOffered(wanted);
		}, DELAY_MS);
		return () => window.clearTimeout(timer);
	}, [locale, pathname]);

	if (!offered || offered === locale) return null;
	const { text, read, stay } = languageHint[offered];

	return (
		<aside
			className="cv-language-hint cv-locale-sans"
			lang={offered}
			aria-label={text}
		>
			<p>{text}</p>
			<div>
				<Link
					prefetch
					href={createLocalizedPath(pathname, offered)}
					hrefLang={offered}
					data-sound="page"
				>
					<Icon
						icon={localeFlags[offered]}
						className="cv-flag h-4 w-4"
						aria-hidden="true"
					/>
					{read}
				</Link>
				<button type="button" onClick={() => setOffered(undefined)}>
					{stay}
				</button>
			</div>
		</aside>
	);
}
