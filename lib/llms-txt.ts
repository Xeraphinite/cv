import { defaultLocale, type Locale, locales } from "@/i18n";
import { appConfig, cvPdfPath } from "@/lib/config/app-config";
import { getBundledCVData } from "@/lib/load-cv-data-edge";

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
			"A short introduction with news, papers, skills and trivia.",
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
		.replace(/<New \/>/g, " (new!)")
		.replace(/<\/?[A-Za-z][^>]*>/g, "")
		.trim();
}

function formatEducationLine(item: {
	institution: string;
	area: string;
	degree: string;
	startDate: string;
	endDate: string;
}) {
	const degreeLabel = compact(
		[item.degree, item.area].filter(Boolean).join(", "),
	);
	const dateLabel = compact(
		[item.startDate, item.endDate].filter(Boolean).join(" - "),
	);

	return [degreeLabel, item.institution, dateLabel].filter(Boolean).join(", ");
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

export async function buildLlmsText(inputLocale?: string) {
	const locale = normalizeLocale(inputLocale);
	const labels = llmsLabels[locale];
	const { hero, education, experience, publications } =
		await getBundledCVData(locale);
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
			labels.education,
			education.map((item) => `- ${formatEducationLine(item)}`),
		),
		...section(
			labels.research,
			experience.map(
				({ position, company, startDate, endDate }) =>
					`- ${[
						position,
						company,
						[startDate, endDate].filter(Boolean).join(" - "),
					]
						.map(compact)
						.filter(Boolean)
						.join(", ")}`,
			),
		),
		...section(
			labels.publications,
			publications.map((item) => `- ${formatPublicationLine(item)}`),
		),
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
