"use client";

import type { MDXComponents } from "mdx/types.js";
import { useLocale } from "next-intl";
import {
	createContext,
	type FocusEvent,
	Fragment,
	type PointerEvent,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { HandFace } from "@/components/board/hand-face";
import { DotModel, isSceneName } from "@/components/ui/dot-model";
import { Icon, type IconifyIcon } from "@/components/ui/icon";
import { MarkdownText } from "@/components/ui/markdown-text";
import { MediaCard } from "@/components/ui/media-card";
import { New } from "@/components/ui/new-mark";
import type { SupportedLocale } from "@/lib/config/app-config";
import { mediaCards } from "@/lib/media-cards";
import { languageOf } from "@/lib/speech";
import { markNames, readMark } from "@/lib/dot-model/marks";
import { KEPT_IN_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";
import signs from "@/lib/skill-icons.generated.json";
import type { ModelTexts as ModelTextsData } from "@/lib/types/cv";
import { SkillItemBadge, type SkillItemBadgeData } from "./skill-item-badge";
import { ReadingTip, SpokenLanguage, useVoice, Zundamon } from "./voice";

const TAP_DURATION_MS = 2600;
/** Long enough to move on to the next name without a detour. */
const REST_DELAY_MS = 450;

/**
 * Where a model stands on a phone, so that a long column of texts has a rhythm.
 * Without a place it stands on the right. The places are in globals.css.
 */
const PLACES: Record<string, "left" | "wide" | "low" | "large" | "row"> = {
	laptop: "left",
	gpu: "wide",
	page: "left",
	arcade: "row",
	blocks: "low",
	television: "left",
	joystick: "large",
};
interface GreetingText {
	lang: string;
	text: string;
	/** Zundamon says it. Teochew and Hokkien are put together from Japanese syllables. */
	audio: string;
}
/** "Have you eaten?", and in Teochew "Come and have tea!" */
const GREETINGS: Record<string, GreetingText> = {
	noodles: { lang: "zh-CN", text: "吃了吗？", audio: "/audio/eaten-zh.txt" },
	dimsum: { lang: "yue", text: "食咗饭未呀？", audio: "/audio/eaten-yue.txt" },
	gongfu: {
		lang: "nan",
		text: "来食茶！",
		audio: "/audio/eaten-teochew.txt",
	},
	sushi: { lang: "ja", text: "ご飯食べた？", audio: "/audio/eaten-ja.txt" },
	bibimbap: { lang: "ko", text: "밥 먹었어?", audio: "/audio/eaten-ko.txt" },
	zongzi: {
		lang: "nan",
		text: "食饱未？",
		audio: "/audio/eaten-hokkien.txt",
	},
};
/** The side of the Kick model that has the script of a language (`kick.ts`). */
const SIDES: Record<string, number> = { ko: 0, ja: 1, "zh-CN": 2, yue: 2 };
/** On a phone some models stand in a row, and a name plays its own one there. */
const ROWS: Record<string, string[]> = { arcade: ["popn", "arcade", "decks"] };

/** Who stands where in a row while `shown` is on the stage. Nobody comes twice. */
function placesIn(row: string[], shown: string[]) {
	const places = [...row];
	const own = row.indexOf(shown[0]);
	// What is not in the row comes beside its own machine, or into the middle.
	const from = own < 0 ? Math.floor(row.length / 2) : own;
	shown.forEach((scene, index) => {
		if (!row.includes(scene)) places[from + index] = scene;
	});
	return places;
}

const PHONE = "(max-width: 639px)";
const watchPhone = (notify: () => void) => {
	const query = window.matchMedia(PHONE);
	query.addEventListener("change", notify);
	return () => query.removeEventListener("change", notify);
};
const useIsPhone = () =>
	useSyncExternalStore(
		watchPhone,
		() => window.matchMedia(PHONE).matches,
		() => false,
	);

interface Stage {
	/** Puts the scenes of a name on the stage, or plays what is there. */
	show: (scenes?: string[]) => void;
	/** Turns the model to the script of a language. */
	face: (lang: string) => void;
	/** Goes back to the scene that stands for the whole text. */
	rest: (delay?: number) => void;
	/** Zundamon begins or ends what she says beside the scene. */
	speaks: (scene: string, isSpeaking: boolean) => void;
}

const StageContext = createContext<Stage | null>(null);
const SkillsContext = createContext<Map<string, SkillItemBadgeData>>(new Map());

/** A character cut out of a black tile, from the outline its model uses. */
function characterIcon(character: string): IconifyIcon | undefined {
	const name = markNames.find((mark) => mark === character);
	if (!name) return;
	const loops = readMark(name)
		.flat()
		.map((loop) =>
			loop.map(([x, y]) => [12 + x * 6.7, 12 - y * 6.7].join(" ")).join("L"),
		);
	return {
		width: 24,
		height: 24,
		body: `<path fill="currentColor" fill-rule="evenodd" d="M5 1.5H19A3.5 3.5 0 0 1 22.5 5V19A3.5 3.5 0 0 1 19 22.5H5A3.5 3.5 0 0 1 1.5 19V5A3.5 3.5 0 0 1 5 1.5ZM${loops.join("ZM")}Z"/>`,
	};
}

/** Every name in the text carries a small sign, like the skills do. */
function signOf(scene: string) {
	return Object.hasOwn(signs, scene)
		? (signs as Record<string, IconifyIcon>)[scene]
		: undefined;
}

/** The first word or character, which stays on one line with the sign. */
const HEAD =
	/^([\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]|\S+)([^]*)$/u;

/**
 * A name in the text that puts its own model on the stage beside it:
 * `<Toy show="decks">beatmania IIDX</Toy>`. Two scenes stand side by side.
 * An album or a film brings a `card`, and then the name is a link. A language
 * brings a character as its `sign`. Other signs come from the scene.
 * It is inline text, so that long names wrap and punctuation stays tight.
 */
function Toy({
	children,
	show,
	card,
	sign: character,
}: {
	children: string;
	show: string;
	card?: string;
	sign?: string;
}) {
	const locale = useLocale() as SupportedLocale;
	const stage = useContext(StageContext);
	const scenes = show.split(" ");
	const sign = character ? characterIcon(character) : signOf(scenes[0]);
	const [, head, rest] = HEAD.exec(children) ?? [null, children, ""];

	const isPhone = useIsPhone();
	const greeting = GREETINGS[scenes[0]];
	const {
		isSpeaking,
		lang: spoken,
		part,
		voice,
	} = useVoice(greeting?.audio ?? "");
	const isPlaying = part !== undefined;
	useEffect(() => {
		if (greeting) stage?.speaks(scenes[0], isPlaying);
	}, [greeting, isPlaying, scenes[0], stage]);

	const startForTap = () => {
		stage?.show(scenes);
		if (greeting) voice.onClick();
		stage?.rest(TAP_DURATION_MS);
	};

	const shared = {
		className: "cv-toy cv-word cv-locale-sans font-medium",
		"data-hover-sound": "tick",
		// The voice is the answer to the press.
		"data-sound-ignore": greeting ? true : undefined,
		onPointerEnter: (event: PointerEvent) => {
			if (greeting) voice.onPointerEnter();
			if (event.pointerType === "mouse") stage?.show(scenes);
		},
		onPointerLeave: (event: PointerEvent) => {
			if (event.pointerType === "mouse") stage?.rest();
		},
		onFocus: (event: FocusEvent) => {
			if (greeting) voice.onFocus();
			if (event.currentTarget.matches(":focus-visible")) stage?.show(scenes);
		},
		onBlur: () => stage?.rest(),
		onClick: startForTap,
	};
	const content = (
		<>
			<span className="whitespace-nowrap">
				{sign ? <Icon icon={sign} aria-hidden="true" /> : null}
				{head}
			</span>
			{/* `lib/phrases.ts` marks where a long name may break, held or not. */}
			{rest.split("\u200b").map((part, index) => (
				<Fragment key={part}>
					{index ? (
						<span className="whitespace-normal">
							<wbr />
						</span>
					) : null}
					{part}
				</Fragment>
			))}
		</>
	);

	if (card) {
		const media = mediaCards[card];
		if (!media) throw new Error(`Unknown media card: ${card}`);
		return (
			<MediaCard media={media}>
				<a
					{...shared}
					href={media.href[locale]}
					target="_blank"
					rel="noopener noreferrer"
				>
					{content}
				</a>
			</MediaCard>
		);
	}

	const name = (
		<span
			role="button"
			tabIndex={0}
			{...shared}
			onKeyDown={(event) => {
				if (event.key !== "Enter" && event.key !== " ") return;
				event.preventDefault();
				startForTap();
			}}
		>
			{content}
		</span>
	);
	if (!greeting) return name;

	// On a computer the greeting stands beside the dish, and a phone has no room.
	return (
		<ReadingTip
			lang={greeting.lang}
			points={isPhone}
			reading={greeting.text}
			speaks={spoken}
			isPlaying={isPlaying}
			stays={isPhone && isSpeaking}
		>
			{name}
		</ReadingTip>
	);
}

/** A skill in a sentence: `<Skill name="Python" />`. An unlisted one brings its `url` and `note`. */
function Skill({
	name,
	url,
	note,
}: {
	name: string;
	url?: string;
	note?: string;
}) {
	const stage = useContext(StageContext);
	const skill = useContext(SkillsContext).get(name) ?? {
		text: name,
		url,
		description: note,
	};
	const scene = `mark:${name}`;

	const start = () => stage?.show(isSceneName(scene) ? [scene] : undefined);

	// The skill is a link or a button, so this only listens to it.
	return (
		<span
			onPointerEnter={start}
			onPointerLeave={(event) =>
				stage?.rest(event.pointerType === "mouse" ? undefined : TAP_DURATION_MS)
			}
			onFocus={(event) => event.target.matches(":focus-visible") && start()}
			onBlur={() => stage?.rest(TAP_DURATION_MS)}
		>
			<SkillItemBadge item={skill} inline />
		</span>
	);
}

/**
 * A word of another language that Zundamon says:
 * `<Say lang="ko" word="학생" audio="/audio/student-ko.txt">haksaeng</Say>`.
 * The text has it in Latin letters. Pointing at it shows how it is written, and
 * turns the model to that script.
 */
function Say({
	audio,
	children,
	lang,
	word,
}: {
	audio: string;
	children: string;
	lang: string;
	word: string;
}) {
	const stage = useContext(StageContext);
	const { isSpeaking, lang: spoken, part, voice } = useVoice(audio);

	return (
		<ReadingTip
			lang={lang}
			reading={word}
			speaks={spoken}
			isPlaying={part !== undefined}
			stays={isSpeaking}
		>
			<span
				{...voice}
				className="cv-spoken-name cv-word cv-locale-sans font-medium"
				onPointerEnter={(event) => {
					voice.onPointerEnter();
					if (event.pointerType === "mouse") stage?.face(lang);
				}}
				onPointerLeave={(event) => {
					if (event.pointerType === "mouse") stage?.rest();
				}}
				onFocus={(event) => {
					voice.onFocus();
					if (event.currentTarget.matches(":focus-visible")) stage?.face(lang);
				}}
				onBlur={() => stage?.rest()}
				onClick={() => {
					voice.onClick();
					stage?.face(lang);
					stage?.rest(TAP_DURATION_MS);
				}}
			>
				{children}
			</span>
		</ReadingTip>
	);
}

const COMPONENTS: MDXComponents = { Toy, Skill, Say, New };

/** What people say at the table with the dish on the stage. */
function Greeting({ scene, speaks }: { scene: string; speaks: boolean }) {
	const { lang, text, audio } = GREETINGS[scene] ?? {};

	return (
		<>
			{/* The hand of the message wall has all these characters. */}
			<HandFace />
			<p
				className="cv-greeting"
				lang={lang}
				data-shown={text ? "" : undefined}
				data-playing={speaks || undefined}
			>
				{audio ? <Zundamon /> : null}
				{text}
				{audio ? <SpokenLanguage lang={languageOf(audio)} /> : null}
			</p>
		</>
	);
}

function ModelText({ model, text }: { model: string; text: string }) {
	const [shown, setShown] = useState(() => model.split(" "));
	const [playing, setPlaying] = useState(false);
	const [side, setSide] = useState<number>();
	const [speaking, setSpeaking] = useState<string>();
	const timeout = useRef<number | undefined>(undefined);
	const isPhone = useIsPhone();
	const row = isPhone ? ROWS[model] : undefined;
	useEffect(() => () => window.clearTimeout(timeout.current), []);

	const stage = useMemo<Stage>(
		() => ({
			show(scenes) {
				window.clearTimeout(timeout.current);
				if (scenes) setShown(scenes);
				setSide(undefined);
				setPlaying(true);
			},
			face(lang) {
				window.clearTimeout(timeout.current);
				setPlaying(false);
				setSide(SIDES[lang]);
			},
			rest(delay = REST_DELAY_MS) {
				window.clearTimeout(timeout.current);
				timeout.current = window.setTimeout(() => {
					setPlaying(false);
					setSide(undefined);
					setShown(model.split(" "));
				}, delay);
			},
			speaks(scene, isSpeaking) {
				setSpeaking((now) =>
					isSpeaking ? scene : now === scene ? undefined : now,
				);
			},
		}),
		[model],
	);

	const places = row ? placesIn(row, shown) : shown;
	const isStill = (scene: string) =>
		row !== undefined && !shown.includes(scene);

	return (
		<article data-place={PLACES[model]}>
			<div className="cv-model-stage">
				{places.filter(isSceneName).map((scene, index) => (
					<DotModel
						// biome-ignore lint/suspicious/noArrayIndexKey: the place on the stage stays while its scene dissolves.
						key={index}
						scene={scene}
						playing={playing && !isStill(scene)}
						side={side}
					/>
				))}
				{model === "blocks" ? (
					<Greeting scene={shown[0]} speaks={speaking === shown[0]} />
				) : null}
			</div>
			<StageContext.Provider value={stage}>
				<MarkdownText content={text} mdxComponents={COMPONENTS} />
			</StageContext.Provider>
		</article>
	);
}

/** Short texts, each beside a model that answers to its words. */
export function ModelTexts({
	data,
	skills = [],
}: {
	data: ModelTextsData;
	skills?: SkillItemBadgeData[];
}) {
	const byName = useMemo(
		() => new Map(skills.map((skill) => [skill.text, skill])),
		[skills],
	);

	return (
		<SkillsContext.Provider value={byName}>
			<div
				className={cn("cv-body cv-model-texts text-foreground", KEPT_IN_READER)}
			>
				{data.intro ? <MarkdownText content={data.intro} /> : null}
				<div
					className={cn(
						"cv-model-grid grid grid-cols-1 gap-y-6 [&:not(:first-child)]:mt-4",
						KEPT_IN_READER,
					)}
				>
					{data.items.map(({ model, text }) => (
						<ModelText key={model} model={model} text={text} />
					))}
				</div>
			</div>
		</SkillsContext.Provider>
	);
}
