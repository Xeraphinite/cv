import type { SceneName } from "@/lib/dot-model";
import type words from "@/lib/name-card/words.generated.json";

/**
 * The models on the back of the name card, beside the word that they belong to.
 * Run `pnpm exec tsx scripts/card-models.ts` after a change here or to a model;
 * `pnpm cv:test` tells you.
 */
export const cast: [keyof typeof words.en, SceneName[]][] = [
	[
		"research",
		[
			"gpu",
			"page",
			"factory",
			"assembly",
			"sketch",
			"ship",
			"mark:PyTorch",
			"mark:CUDA",
			"mark:Python",
			"mark:vLLM",
			"mark:SGLang",
		],
	],
	[
		"drift",
		[
			"sushi",
			"noodles",
			"dimsum",
			"bibimbap",
			"gongfu",
			"zongzi",
			"blocks",
			"mark:普",
			"mark:粤",
			"mark:潮",
			"mark:あ",
			"mark:가",
		],
	],
	[
		"craft",
		[
			"laptop",
			"keycap",
			"mark:Figma",
			"mark:Typography",
			"mark:Graphic Design",
			"mark:UI/UX Design",
			"mark:TypeScript",
			"mark:JavaScript",
			"mark:React",
			"mark:Next.js",
			"mark:Tailwind CSS",
			"mark:Vite",
			"mark:PWA",
			"mark:Docker",
			"mark:Kubernetes",
			"mark:CLI",
			"mark:Codex",
			"mark:Claude Code",
		],
	],
	[
		"beat",
		[
			"popn",
			"decks",
			"guitar",
			"drums",
			"ez2on",
			"knobs",
			"panels",
			"popkun",
			"djmax",
			"arcaea",
			"tablet",
			"arcade",
			"joystick",
			"switch2",
			"record",
			"clapper",
			"television",
			"kirby",
			"racer",
			"parasol",
			"otome",
			"mathis",
		],
	],
];
