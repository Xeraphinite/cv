import type { SupportedLocale } from "@/lib/config/app-config";
import type glows from "@/lib/media-glows.generated.json";

type Localized = Record<SupportedLocale, string>;

export interface MediaCardData {
	title: Localized;
	/** The artist of an album, or the director and year of a film. */
	by: Localized;
	/** A file in `public/images/media`. Run `pnpm optimize-images` after adding one. */
	image: keyof typeof glows;
	width: number;
	height: number;
	/** Names the text in `messages/*.json` under `media`, and the sign before it. */
	place: "appleMusic" | "netflix" | "site";
	href: Localized;
}

const everywhere = (text: string): Localized => ({
	en: text,
	zh: text,
	ja: text,
});

/** Every storefront has its own page for an album. */
const appleMusic = (album: string): Localized => ({
	en: `https://music.apple.com/us/album/${album}`,
	zh: `https://music.apple.com/cn/album/${album}`,
	ja: `https://music.apple.com/jp/album/${album}`,
});

/** The albums and films in Trivia: `<Toy show="record" card="velvet-summer">`. */
export const mediaCards: Record<string, MediaCardData> = {
	"velvet-summer": {
		title: everywhere("Velvet Summer"),
		by: everywhere("Red Velvet"),
		image: "velvet-summer",
		width: 496,
		height: 496,
		place: "appleMusic",
		href: appleMusic("velvet-summer-summer-mini-album-ep/6794291724"),
	},
	"cute-anxiety": {
		title: everywhere("Cute & Anxiety"),
		by: everywhere("Yves"),
		image: "cute-anxiety",
		width: 496,
		height: 496,
		place: "appleMusic",
		href: appleMusic("cute-anxiety-ep/6822634780"),
	},
	"possible-love": {
		title: { en: "Possible Love", zh: "可能的爱", ja: "もしもの愛" },
		by: {
			en: "Lee Chang-dong, 2026",
			zh: "李沧东，2026",
			ja: "イ・チャンドン、2026",
		},
		image: "possible-love",
		width: 400,
		height: 593,
		place: "netflix",
		href: everywhere("https://www.netflix.com/title/82106490"),
	},
	"all-of-a-sudden": {
		title: {
			en: "All of a Sudden",
			zh: "All of a Sudden",
			ja: "急に具合が悪くなる",
		},
		by: {
			en: "Hamaguchi Ryusuke, 2026",
			zh: "滨口龙介，2026",
			ja: "濱口竜介、2026",
		},
		image: "all-of-a-sudden",
		width: 400,
		height: 564,
		place: "site",
		href: everywhere("https://www.bitters.co.jp/soudain/"),
	},
};
