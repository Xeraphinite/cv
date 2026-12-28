export const appConfig = {
	site: {
		metadataBase: "https://keyzh.pages.dev",
		namesByLocale: {
			en: "Keyou Zheng",
			zh: "郑恪悠",
			ja: "鄭恪悠",
		} as const,
		descriptionsByLocale: {
			en: "Keyou (Key) Zheng, Laboratory of Media Dynamics, Hokkaido University. News, papers, skills and trivia.",
			zh: "郑恪悠，北海道大学 Laboratory of Media Dynamics。这里有新闻、论文、技能和冷知识。",
			ja: "鄭恪悠、北海道大学 Laboratory of Media Dynamics。ニュース、論文、スキル、トリビアを載せています。",
		} as const,
	},
	intl: {
		locales: ["en", "zh", "ja"] as const,
		defaultLocale: "en" as const,
		localeLabels: {
			en: "English",
			zh: "中文",
			ja: "日本語",
		} as const,
		localeFlags: {
			en: "twemoji:flag-united-states",
			zh: "twemoji:flag-china",
			ja: "twemoji:flag-japan",
		} as const,
	},
	cvData: {
		defaultTomlFilePath: "data/cv.toml",
		defaultSourceLocale: "en" as const,
		localizedTomlDir: "data",
		localizedTomlTemplate: "cv.{locale}.toml",
		fallbackLocale: "zh" as const,
	},
};

export type SupportedLocale = (typeof appConfig.intl.locales)[number];

export function cvPdfPath(locale?: string, lastUpdated?: string) {
	const suffix = locale === "zh" || locale === "ja" ? `.${locale}` : "";
	const version = lastUpdated ? `?v=${encodeURIComponent(lastUpdated)}` : "";
	return `/files/cv${suffix}.pdf${version}`;
}

// First page of the same Typst document, written next to its PDF.
export function cvPreviewPath(locale?: string, lastUpdated?: string) {
	return cvPdfPath(locale, lastUpdated).replace(".pdf", ".webp");
}
