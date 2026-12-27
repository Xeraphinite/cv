import { ReadingSection } from "@/components/layout/reading-text";
import { LinkPreviewProvider } from "@/components/ui/link-preview";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CVData } from "@/lib/types/cv";
import { AwardsSection } from "./awards-section";
import { CopyrightsSection } from "./copyrights-section";
import { ownerOf, publicationsOf, skillGroupsOf } from "./cv-content";
import { EducationSection } from "./education-section";
import { ExperienceSection } from "./experience-section";
import { PatentsSection } from "./patents-section";
import { PublicationsSection } from "./publications-section";
import { SkillListSection } from "./skill-list-section";

/** The sections that have content, in the order of the page. */
export function fullSectionsOf(data: CVData) {
	return (
		[
			["education", data.education],
			["publications", data.publications],
			["experience", data.experience],
			["awards", data.awards],
			["patents", data.patents],
			["copyrights", data.copyrights],
			["skills", data.skills?.skills],
		] as const
	).flatMap(([id, items]) => (items?.length ? [id] : []));
}

/** Everything in the CV as text, including what the home page leaves out. */
export function FullCV({ data }: { data: CVData }) {
	const publications = publicationsOf(data);
	const owner = ownerOf(data);

	return (
		<TooltipProvider delayDuration={120}>
			<LinkPreviewProvider publications={publications}>
				<ReadingSection id="education">
					<EducationSection
						data={data.education}
						config={data.sectionConfig?.education}
					/>
				</ReadingSection>
				<ReadingSection id="publications">
					<PublicationsSection data={publications} plain {...owner} />
				</ReadingSection>
				<ReadingSection id="experience">
					<ExperienceSection data={data.experience} />
				</ReadingSection>
				<ReadingSection id="awards">
					<AwardsSection data={data.awards} />
				</ReadingSection>
				<ReadingSection id="patents">
					<PatentsSection data={data.patents ?? []} {...owner} />
				</ReadingSection>
				<ReadingSection id="copyrights">
					<CopyrightsSection data={data.copyrights ?? []} {...owner} />
				</ReadingSection>
				<ReadingSection id="skills">
					<SkillListSection data={{ skills: skillGroupsOf(data) }} />
				</ReadingSection>
			</LinkPreviewProvider>
		</TooltipProvider>
	);
}
