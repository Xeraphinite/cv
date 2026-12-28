import { getTranslations } from "next-intl/server";
import {
	publicationsOf,
	skillGroupsOf,
} from "@/components/sections/cv-content";
import { defaultLocale, type Locale, locales } from "@/i18n";
import { appConfig, cvPdfPath } from "@/lib/config/app-config";
import { getCVData } from "@/lib/load-cv-data";
import type { ModelTexts } from "@/lib/types/cv";

/** A file and what is in it. */
type FileLabel = readonly [title: string, description: string];

interface LlmsLabels {
	summary: string;
	files: string;
	home: FileLabel;
	cv: FileLabel;
	pdf: FileLabel;
	statement: FileLabel;
	others: string;
	about: string;
	identity: string;
	contact: string;
	education: string;
	research: string;
	publications: string;
}

const llmsLabels: Record<Locale, LlmsLabels> = {
	en: {
		summary:
			"The academic profile of Keyou (Key) Zheng for language models. The website is made from the same data, so both say the same.",
		files: "Files",
		home: [
			"Home page",
			"A short introduction with news, the current project, papers, skills and trivia.",
		],
		cv: [
			"CV",
			"Every record as plain text: education, papers, projects, awards, patents and software copyrights.",
		],
		pdf: ["CV as a PDF", "The same CV to print or attach."],
		statement: [
			"About this website",
			"Accessibility and privacy, in Markdown.",
		],
		about: "About",
		identity: "Identity",
		contact: "Contact",
		education: "Education",
		research: "Research Experience",
		publications: "Publications",
		others: "Other languages",
	},
	zh: {
		summary:
			"郑恪悠（Keyou Zheng）的学术档案，写给语言模型看。网站用的是同一份数据，两边内容一致。",
		files: "文件",
		home: ["首页", "简短的自我介绍，还有新闻、论文、技能和冷知识。"],
		cv: ["CV", "全部经历的纯文字版：教育、论文、项目、奖项、专利和软著。"],
		pdf: ["CV 的 PDF", "同一份 CV，方便打印和附在邮件里。"],
		statement: ["关于本网站", "无障碍与隐私说明，Markdown 格式。"],
		about: "简介",
		identity: "身份",
		contact: "联系方式",
		education: "教育经历",
		research: "科研经历",
		publications: "论文",
		others: "其他语言",
	},
	ja: {
		summary:
			"鄭恪悠（Keyou Zheng）の研究プロフィールを言語モデル向けにまとめたものです。サイトと同じデータから作られ、内容は同じです。",
		files: "ファイル",
		home: ["ホーム", "短い自己紹介と、ニュース、論文、スキル、トリビア。"],
		cv: [
			"CV",
			"学歴、論文、プロジェクト、受賞、特許、ソフトウェア著作権をすべて文字で載せています。",
		],
		pdf: ["CV の PDF", "印刷や添付に使える同じ CV です。"],
		statement: [
			"このサイトについて",
			"アクセシビリティとプライバシー。Markdown 形式です。",
		],
		about: "自己紹介",
		identity: "プロフィール",
		contact: "連絡先",
		education: "学歴",
		research: "研究経験",
		publications: "論文",
		others: "ほかの言語",
	},
};

function isLocale(value: string): value is Locale {
	return locales.includes(value as Locale);
}

function normalizeLocale(locale?: string): Locale {
	if (locale && isLocale(locale)) {
		return locale;
	}

	return defaultLocale;
}

function compact(value?: string) {
	return value?.replace(/\s+/g, " ").trim() ?? "";
}

/** The words of an MDX text, without its notes and components. */
function plain(text?: string) {
	return (text ?? "")
		.replace(/<SideNote\b[^>]*>[\s\S]*?<\/SideNote>/g, "")
		.replace(/<HandName\b[^>]*\btext="([^"]*)"[^>]*>/g, "$1")
		.replace(/<\w+\b[^>]*\bname="([^"]*)"[^>]*\/>/g, "$1")
		.replace(/<New \/>/g, " (new!)")
		.replace(/<\/?[A-Za-z][^>]*>/g, "")
		.trim();
}

function formatPublicationLine(item: {
	authors: string[];
	title: string;
	publishedIn: string;
	doi?: string;
	url?: string;
	year?: string;
}) {
	const doi = compact(item.doi);
	const link = compact(item.url) || (doi ? `https://doi.org/${doi}` : "");
	const title = compact(item.title);

	return [
		item.authors.length > 0 ? `${item.authors.join(", ")}.` : "",
		link ? `[${title}](${link}).` : `${title}.`,
		`${[item.publishedIn, item.year].map(compact).filter(Boolean).join(", ")}.`,
		doi ? `DOI: ${doi}.` : "",
	]
		.filter(Boolean)
		.join(" ");
}

/** The two ends of a time, or the one that there is. */
const period = (start: string, end?: string) =>
	[start, end].map(compact).filter(Boolean).join(" - ");

/** An entry with what belongs to it, one step further in. */
const entry = (
	title: (string | undefined)[],
	notes: (string | undefined)[],
) => [
	`- ${title.map(compact).filter(Boolean).join(", ")}`,
	...notes
		.map(compact)
		.filter(Boolean)
		.map((text) => `  - ${text}`),
];

/**
 * Everything that the website says about its owner, for language models. The
 * pages point to it, so that a program does not have to read their markup.
 */
export async function buildLlmsText(inputLocale?: string) {
	const locale = normalizeLocale(inputLocale);
	const labels = llmsLabels[locale];
	const [data, name] = await Promise.all([
		getCVData(locale, { strict: true }),
		getTranslations({ locale, namespace: "sections" }),
	]);
	const { hero, education, experience } = data;
	const { social } = hero;
	const site = appConfig.site.metadataBase.replace(/\/$/, "");
	const urlOf = (path: string, language = locale) =>
		`${site}${language === defaultLocale ? "" : `/${language}`}${path}`;
	const file = ([title, description]: FileLabel, url: string) =>
		`- [${title}](${url}): ${description}`;
	const facts = (rows: [label: string, value?: string][]) =>
		rows
			.filter(([, value]) => compact(value))
			.map(([label, value]) => `- ${label}: ${compact(value)}`);
	const section = (title: string, lines: string[]) =>
		lines.length > 0 ? ["", `## ${title}`, "", ...lines] : [];
	const texts = (from?: ModelTexts) =>
		[from?.intro, ...(from?.items ?? []).map(({ text }) => text)]
			.map(plain)
			.filter(Boolean)
			.flatMap((text, index) => (index ? ["", text] : [text]));

	const lines = [
		`# ${compact(hero.enName || hero.name)}`,
		"",
		`> ${labels.summary}`,
		...section(labels.about, [plain(hero.bio)].filter(Boolean)),
		...section(labels.files, [
			file(labels.cv, urlOf("/cv")),
			file(labels.pdf, `${site}${cvPdfPath(locale)}`),
			file(labels.home, urlOf("") || site),
			file(labels.statement, urlOf("/about.md")),
		]),
		...section(
			labels.identity,
			facts([
				["Name", hero.name],
				["English name", hero.enName === hero.name ? "" : hero.enName],
				["Also written", hero.aliases?.join(", ")],
				["Location", hero.location],
				["Affiliation", hero.affiliation?.join(", ")],
			]),
		),
		...section(
			labels.contact,
			facts([
				["Email", social.email],
				["Website", social.website || site],
				["GitHub", social.github],
				["Google Scholar", social.googleScholar],
				["Bluesky", social.bluesky],
			]),
		),
		...section(
			name("news"),
			(data.news ?? []).map(
				(item) =>
					`- ${compact(item.date)}: ${plain(item.summary || item.title)}`,
			),
		),
		...section(name("project"), texts(data.making)),
		...section(
			labels.education,
			education.flatMap((item) =>
				entry(
					[
						item.degree,
						item.area === item.degree ? "" : item.area,
						item.institution,
						period(item.startDate, item.endDate),
					],
					item.highlights,
				),
			),
		),
		...section(
			labels.publications,
			publicationsOf(data).flatMap((item) => [
				`- ${formatPublicationLine(item)}`,
				...[
					[
						item.type,
						...(item.indexing ?? []),
						...(item.metadata ?? []),
						item.impactFactor ? `IF ${item.impactFactor}` : "",
					]
						.map(compact)
						.filter(Boolean)
						.join(", "),
					compact(item.abstract),
				]
					.filter(Boolean)
					.map((text) => `  - ${text}`),
			]),
		),
		...section(
			labels.research,
			experience.flatMap((item) =>
				entry(
					[item.position, item.company, period(item.startDate, item.endDate)],
					[item.summary, ...(item.highlights ?? [])],
				),
			),
		),
		...section(
			name("awards"),
			(data.awards ?? []).flatMap((item) =>
				entry([item.name, item.institute, item.date], [item.description]),
			),
		),
		...section(
			name("patents"),
			(data.patents ?? []).flatMap((item) =>
				entry(
					[
						item.title,
						`${item.country} ${item.number}`,
						item.status,
						item.filed,
					],
					[item.inventors.join(", ")],
				),
			),
		),
		...section(
			name("copyrights"),
			(data.copyrights ?? []).flatMap((item) =>
				entry(
					[item.title, item.country, item.status, item.year],
					[item.holders.join(", ")],
				),
			),
		),
		...section(name("skills"), [
			...Object.entries(skillGroupsOf(data)).map(
				([category, items]) =>
					`- ${category}: ${items.map(({ text }) => text).join(", ")}`,
			),
			"",
			...texts(data.toolbox),
		]),
		...section(name("trivia"), texts(data.trivia)),
		...section(
			labels.others,
			locales
				.filter((language) => language !== locale)
				.map(
					(language) =>
						`- [${appConfig.intl.localeLabels[language]}](${urlOf("/llms.txt", language)})`,
				),
		),
	];

	return `${lines.join("\n")}\n`;
}

export function createLlmsTextResponse(body: string) {
	return new Response(body, {
		headers: {
			"content-type": "text/plain; charset=utf-8",
		},
	});
}
