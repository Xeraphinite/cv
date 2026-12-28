import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";

import { defaultLocale, locales } from "./i18n";

const localize = createMiddleware({
	// A list of all locales that are supported.
	locales,

	// Used when no locale matches.
	defaultLocale,

	// Use no prefix for default locale (e.g. /, /about) and prefixes for others (e.g. /zh/about).
	localePrefix: "as-needed",

	// Keep default locale on unprefixed routes instead of auto-redirecting to browser locale.
	localeDetection: false,

	// The path says the language, so nothing is stored. The privacy statement counts on it.
	localeCookie: false,

	// Alternate links for better SEO.
	alternateLinks: true,
});

/** The Markdown that says the same as a page. */
function markdownOf(pathname: string) {
	const [, first = "", ...rest] = pathname.replace(/\/$/, "").split("/");
	const isLocale = (locales as readonly string[]).includes(first);
	const prefix = isLocale && first !== defaultLocale ? `/${first}` : "";
	const page = isLocale ? rest.join("/") : [first, ...rest].join("/");
	if (page === "about") return `${prefix}/about.md`;
	return page === "" || page === "cv" ? `${prefix}/llms.txt` : undefined;
}

/**
 * Programs that read for a language model ask for Markdown. They get it at the
 * address of the page. Browsers never ask for it, and hear where it is.
 */
export default function middleware(request: NextRequest) {
	const markdown = markdownOf(request.nextUrl.pathname);
	const accept = request.headers.get("accept") ?? "";
	if (markdown && accept.includes("text/markdown")) {
		const response = NextResponse.rewrite(new URL(markdown, request.url));
		response.headers.append("Vary", "Accept");
		return response;
	}
	const response = localize(request);
	if (markdown) {
		response.headers.append("Vary", "Accept");
		response.headers.append(
			"Link",
			`<${markdown}>; rel="alternate"; type="text/markdown"`,
		);
	}
	return response;
}

export const config = {
	// Match all pathnames except `/api`, `/_next`, `/_vercel`, and file requests.
	matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
