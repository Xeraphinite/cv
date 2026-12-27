import type { CVData } from "@/lib/types/cv";
import type { SkillItemBadgeData } from "./skill-item-badge";

export const publicationsOf = (data: CVData) =>
	(data.publications ?? []).map((publication) => ({
		...publication,
		publishedIn:
			publication.journal || publication.publishedIn || "Unknown Venue",
	}));

export const ownerOf = ({ hero }: CVData) => ({
	ownerName: hero.name,
	ownerEnName: hero.enName,
	ownerAliases: hero.aliases,
});

export function skillsOf(data: CVData): SkillItemBadgeData[] {
	return (data.skills?.skills ?? []).flatMap((skill) => {
		const text = skill.text || skill.name;
		return text
			? [
					{
						text,
						icon: skill.icon,
						url: skill.url,
						code: skill.code,
						description: skill.description,
					},
				]
			: [];
	});
}

export function skillGroupsOf(data: CVData) {
	const groups: Record<string, SkillItemBadgeData[]> = {};
	for (const category of data.skills?.categories ?? []) {
		const items = skillsOf({
			...data,
			skills: {
				...data.skills,
				skills: data.skills.skills.filter((item) => item.category === category),
			},
		});
		if (items.length) groups[category] = items;
	}
	return groups;
}

/** "Label: text" as its two parts, or the text alone. */
export function splitLabel(value: string) {
	const [, label, text] =
		value.match(/^\**([^:：*]{1,40})\**[:：]\**\s*([\s\S]+)$/) ?? [];
	return text ? { label: label.trim(), text } : { text: value };
}

/** The lines under a degree, without the semicolons that the PDF needs. */
export function detailsOf(highlights: string[] = []) {
	return highlights.map((line) => splitLabel(line.replace(/[;；]$/, "")));
}
