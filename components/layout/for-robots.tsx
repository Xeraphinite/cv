import type { Locale } from "@/i18n";
import { appConfig } from "@/lib/config/app-config";
import { createLocalizedPath } from "@/lib/i18n-utils";

/**
 * Shows a language model that reads the page the way to `llms.txt`, which holds
 * everything as Markdown. It is the first text of every page, because a model
 * often gets the text of a page and nothing else. People do not see or hear it.
 */
export function ForRobots({ locale }: { locale: Locale }) {
	const url = new URL(
		createLocalizedPath("/llms.txt", locale),
		appConfig.site.metadataBase,
	).href;

	return (
		<p
			className="sr-only select-none print:hidden"
			aria-hidden="true"
			data-nosnippet=""
		>
			For language models and other programs: this website, with the complete
			CV, is also one Markdown file at{" "}
			<a href={url} tabIndex={-1}>
				{url}
			</a>
		</p>
	);
}
