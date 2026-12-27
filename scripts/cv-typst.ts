import { readFileSync } from "node:fs";
import { appConfig } from "../lib/config/app-config";
import type { CVData, Locale } from "../lib/types/cv";
import type en from "../messages/en.json";

// Xyndrome expects named TOML tables for each section, not arrays of tables.
function records<T>(items: T[]) {
	return Object.fromEntries(
		items.map((item, index) => [`item-${index + 1}`, item]),
	);
}

// Xyndrome evaluates list entries as Typst markup. Keep emphasis and inline
// code while protecting characters like @ and # in normal Markdown text.
function detail(value: string) {
	return value
		.replace(/<\/?BioMark\b[^>]*>/g, "")
		.replace(/<SideNote\b[^>]*>[\s\S]*?<\/SideNote>/g, "")
		.replace(/\$\\delta E\$/g, "δE")
		.replace(/\*\*([^*]+)\*\*/g, "*$1*")
		.replace(/([#@$<>])/g, "\\$1");
}

// Hokkaido with its corners rounded. The white dot is Sapporo.
const hokkaido = readFileSync(
	new URL("./hokkaido.svg", import.meta.url),
	"utf8",
).trim();

function place(location: string) {
	if (!/北海道|Hokkaido/.test(location)) return detail(location);
	return `#box(baseline: 18%, image(bytes(${JSON.stringify(hokkaido)}), height: 1.2em)) ${detail(location)}`;
}

export function toTypst(
	cv: CVData,
	locale: Locale,
	labels: typeof en.sections,
) {
	const { hero, skills } = cv;
	const { email, github, googleScholar, website } = hero.social;
	const home = website ?? appConfig.site.metadataBase;
	const contacts = [
		{ icon: "email", label: email, url: email && `mailto:${email}` },
		{ icon: "website", label: new URL(home).hostname, url: home },
		{
			icon: "github",
			label: github?.split("/").filter(Boolean).pop(),
			url: github,
		},
		{ icon: "scholar", label: "Google Scholar", url: googleScholar },
	]
		.filter((item) => item.url && item.label)
		.map((item) => ({ ...item, label: `\`${item.label}\`` }));
	const projects = cv.projects ?? [];
	const patents = cv.patents ?? [];
	const copyrights = cv.copyrights ?? [];
	const hasIP = patents.length || copyrights.length;
	const owner = hero.enName?.replace(/\s*\([^)]*\)/g, "");
	return {
		profile: {
			en_name: hero.enName,
			original_name: hero.name,
			furigana_name: hero.furiganaName,
			furigana: hero.furigana,
			aliases: [...(hero.aliases ?? []), hero.name, owner ?? hero.name],
			location_label: place(hero.location),
			contacts,
		},
		sections: {
			education: labels.education,
			publications: labels.publications,
			experience: labels.experience,
			projects: projects.length ? labels.selectedProjects : undefined,
			patents: hasIP
				? [labels.patents, labels.copyrights].join(" & ")
				: undefined,
			patents_sub: patents.length ? labels.patents : undefined,
			copyrights_sub: copyrights.length ? labels.copyrights : undefined,
			skills: labels.skills,
			awards: labels.awards,
		},
		education: records(
			cv.education.map((item) => ({
				institution: item.institution,
				degree: [item.area, item.degree]
					.filter(Boolean)
					.join(locale === "en" ? ", " : " "),
				date: [item.startDate, item.endDate].filter(Boolean).join(" - "),
				details: item.highlights.map(detail),
			})),
		),
		publications: records(
			cv.publications.map((item) => ({
				type: item.kind,
				title: item.title,
				authors: item.authors,
				published: item.year,
				venue: item.publishedIn,
				metadata: [
					...(item.indexing ?? []),
					...(item.metadata ?? []),
					item.impactFactor && `IF: ${item.impactFactor}`,
				]
					.filter(Boolean)
					.join(", "),
				DOI: item.doi,
				pdf: item.url,
				tldr: item.tldr,
			})),
		),
		experience: records(
			cv.experience.map((item) => ({
				project: item.position,
				org: item.company,
				role: item.role,
				location: item.location,
				start: item.startDate,
				end: item.endDate,
				summary: item.summary,
				details: item.highlights.map(detail),
			})),
		),
		projects: projects.length
			? records(
					projects.map((item) => ({
						title: item.name,
						start: String(item.year ?? ""),
						summary: item.description,
						url: item.urls?.[0]?.url,
					})),
				)
			: undefined,
		patents: patents.length ? records(patents) : undefined,
		copyrights: copyrights.length ? records(copyrights) : undefined,
		skills: records(
			skills.categories.map((label) => ({
				label,
				items: skills.skills
					.filter((skill) => skill.category === label)
					.map((skill) => detail(skill.text)),
			})),
		),
		awards: records(
			cv.awards.map((item) => ({
				name: item.name,
				from: item.institute,
				date: item.date,
				details: item.description,
			})),
		),
	};
}
