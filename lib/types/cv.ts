import type { SupportedLocale } from "@/lib/config/app-config";

export interface SocialLinks {
	email?: string;
	github?: string;
	wechat?: string;
	website?: string;
	writing?: string;
	googleScholar?: string;
	orcid?: string;
	bluesky?: string;
	// Deprecated fields - keeping for backward compatibility but not using in UI
	phone?: string;
	linkedin?: string;
	researchGate?: string;
	twitter?: string;
}

export interface GitHubProfileData {
	login: string;
	name: string;
	bio?: string;
	avatarUrl?: string;
	followers: number;
	following: number;
	publicRepos: number;
	contributions: number;
	contributionLevels: number[];
	contributionStart?: string;
	contributionEnd?: string;
	verifiedAt: string;
}

export interface GoogleScholarProfileData {
	name: string;
	affiliation: string;
	interests: string[];
	citations: number;
	hIndex: number;
	i10Index: number;
	citationsByYear: Array<{
		year: number;
		citations: number;
	}>;
	verifiedAt: string;
}

export interface BlueskyProfileData {
	handle: string;
	displayName?: string;
	description?: string;
	avatarUrl?: string;
	followersCount?: number;
	followsCount?: number;
	postsCount?: number;
	verifiedAt: string;
}

export interface SocialProfileData {
	github: GitHubProfileData;
	googleScholar: GoogleScholarProfileData;
	bluesky: BlueskyProfileData;
}

export interface Hero {
	name: string;
	enName?: string;
	aliases?: string[];
	furiganaName?: string;
	furigana?: string;
	avatar: string;
	portrait?: string;
	location: string;
	age: string;
	position?: string;
	/** The university, then the lab. They stand on the name card. */
	affiliation?: string[];
	bio?: string;
	description?: string;
	social: SocialLinks;
}

export interface EducationItem {
	institution: string;
	area: string;
	degree: string;
	supervisor?: string;
	startDate: string;
	endDate: string;
	summary?: string;
	highlights: string[];
}

export interface EducationSectionConfig {
	splitExpectedLine?: boolean;
}

export interface SectionConfig {
	education?: EducationSectionConfig;
}

export interface PublicationItem {
	id?: string;
	kind?: string;
	title: string;
	authors: string[];
	year?: string;
	type: string;
	status: string;
	indexing?: string[];
	metadata?: string[];
	impactFactor?: number;
	publishedIn: string;
	/** As others cite it: "ICML 2026". For narrow windows. */
	venueShort?: string;
	abstract?: string;
	tldr?: string;
	doi?: string;
	url?: string;
	image?: string;
	imageAlt?: string;
	/** Scene name from `lib/dot-model`, shown instead of the image. */
	model?: string;
	highlight?: boolean;
	involved?: boolean;
	journal?: string;
}

export interface ExperienceItem {
	role?: string;
	position: string;
	company: string;
	location?: string;
	startDate: string;
	endDate: string;
	summary?: string;
	highlights: string[];
}

export interface AwardItem {
	name: string;
	institute: string;
	date: string;
	description?: string;
}

export interface PatentItem {
	number: string;
	title: string;
	filed: string;
	status: string;
	country: string;
	inventors: string[];
}

export interface CopyrightItem {
	title: string;
	year: string;
	status: string;
	country: string;
	holders: string[];
}

export interface SkillItem {
	text: string;
	category: string;
	description?: string;
	icon?: string;
	url?: string;
	code?: boolean;
	// Backward compatibility for legacy localized payloads.
	name?: string;
}

export interface Skills {
	categories: string[];
	skills: SkillItem[];
}

export interface TalkItem {
	title: string;
	event: string;
	location?: string;
	date: string;
	type?: string;
	description?: string;
	url?: string;
}

export interface NewsItem {
	title: string;
	outlet: string;
	date: string;
	summary?: string;
	url?: string;
}

export interface ProjectUrl {
	label: string;
	url: string;
	icon?: string;
}

export interface ProjectPreviewImage {
	src: string;
	alt?: string;
}

export interface ProjectTechItem {
	text: string;
	icon?: string;
	url?: string;
	code?: boolean;
	description?: string;
}

export interface ProjectItem {
	name: string;
	description: string;
	year?: string | number;
	status?: string;
	previewImages?: ProjectPreviewImage[];
	tech?: ProjectTechItem[];
	urls?: ProjectUrl[];
}

/** Short texts, each beside a dot model. */
export interface ModelTexts {
	intro?: string;
	items: { model: string; text: string }[];
}

export interface CVData {
	hero: Hero;
	education: EducationItem[];
	sectionConfig?: SectionConfig;
	publications: PublicationItem[];
	experience: ExperienceItem[];
	projects?: ProjectItem[];
	news?: NewsItem[];
	awards: AwardItem[];
	patents?: PatentItem[];
	copyrights?: CopyrightItem[];
	skills: Skills;
	talks?: TalkItem[];
	/** What the owner is making now. `projects` are the ones in the CV. */
	making?: ModelTexts;
	trivia?: ModelTexts;
	toolbox?: ModelTexts;
}

export type Locale = SupportedLocale;

export interface LocalizedCVData extends CVData {
	locale: Locale;
}
