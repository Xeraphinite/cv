import { MessageWall } from "@/components/board/message-wall";
import { CVFooter } from "@/components/layout/cv-footer";
import { ReadingSection, ReadingText } from "@/components/layout/reading-text";
import { StandingFoot, StandingRail } from "@/components/layout/turning-page";
import { LinkPreviewProvider } from "@/components/ui/link-preview";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CVData, SocialProfileData } from "@/lib/types/cv";
import { BioSection } from "./bio-section";
import { ContactsProvider } from "./contact-card";
import { ownerOf, publicationsOf, skillsOf } from "./cv-content";
import { HeroSection } from "./hero-section";
import { NewsSection } from "./news-section";
import { PleadingMark } from "./pleading-mark";
import { ProjectSection } from "./project-section";
import { ProjectsSection } from "./projects-section";
import { PublicationsSection } from "./publications-section";
import { SkillsSection } from "./skills-section";
import { TriviaSection } from "./trivia-section";

interface CVProps {
	data: CVData | null;
	locale?: string;
	lastUpdated: string;
	socialProfiles?: SocialProfileData;
}

export function CV({ data, locale, lastUpdated, socialProfiles }: CVProps) {
	if (!data) return null;

	const projectsData = data.projects || [];
	const publicationsData = publicationsOf(data);

	return (
		<TooltipProvider delayDuration={120}>
			<ContactsProvider hero={data.hero} socialProfiles={socialProfiles}>
				<LinkPreviewProvider publications={publicationsData}>
					<div className="cv-container cv-container--margin pt-4 sm:pt-0 lg:pt-4 lg:pb-6">
						<div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:gap-10">
							<StandingRail>
								<div className="cv-rail pt-4 lg:sticky lg:top-4 lg:bottom-4 lg:flex lg:h-[calc(100vh-2rem)] lg:flex-col">
									<section
										id="hero"
										className="lg:-ml-8 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pl-8"
									>
										<HeroSection data={data.hero} locale={locale} />
									</section>

									<StandingFoot>
										<div className="hidden lg:block">
											<CVFooter
												compact
												showPreferences
												className="block max-w-none"
											/>
										</div>
									</StandingFoot>
								</div>
							</StandingRail>

							<ReadingText>
								{data.hero.bio && (
									<ReadingSection id="about">
										<BioSection bio={data.hero.bio} />
									</ReadingSection>
								)}

								{data.news && data.news.length > 0 && (
									<ReadingSection id="news">
										<NewsSection data={data.news} />
									</ReadingSection>
								)}

								{data.making?.items.length ? (
									<ReadingSection id="project">
										<ProjectSection data={data.making} />
									</ReadingSection>
								) : null}

								{publicationsData.length > 0 && (
									<ReadingSection id="publications">
										<PublicationsSection
											data={publicationsData}
											{...ownerOf(data)}
										/>
									</ReadingSection>
								)}

								{data.toolbox?.items.length ? (
									<ReadingSection id="skills">
										<SkillsSection
											data={data.toolbox}
											skills={skillsOf(data)}
										/>
									</ReadingSection>
								) : null}

								{data.trivia?.items.length ? (
									<ReadingSection id="trivia">
										<TriviaSection data={data.trivia} />
									</ReadingSection>
								) : null}

								{projectsData.length > 0 && (
									<ReadingSection id="projects">
										<ProjectsSection data={projectsData} />
									</ReadingSection>
								)}

								{/* The end of what the owner says. The visitors follow. */}
								<PleadingMark lastUpdated={lastUpdated} />

								<MessageWall />
							</ReadingText>
						</div>
					</div>
				</LinkPreviewProvider>
			</ContactsProvider>
		</TooltipProvider>
	);
}
