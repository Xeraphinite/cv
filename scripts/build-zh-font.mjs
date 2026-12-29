// Subset the Chinese and Korean faces and the hand of the margin without changing
// their glyph outlines. Run `pnpm fonts:build` after adding Chinese or Korean text
// or a note. `--check` only reports gaps.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { parse } from "smol-toml";

const kingHwa = {
	url: "https://raw.githubusercontent.com/KonghaYao/chinese-free-web-font-storage/branch/packages/jhlst/fonts/%E4%BA%AC%E8%8F%AF%E8%80%81%E5%AE%8B%E4%BD%93v2.002.ttf",
	sha256: "35d92af5ac4e9485e8e7749098e67211da5885d2697d95aea979fe4acd19ee2a",
	file: "node_modules/.cache/kinghwa/KingHwaOldSong.ttf",
};
const yozai = {
	url: "https://github.com/lxgw/yozai-font/releases/download/v0.868/Yozai-Medium.ttf",
	sha256: "05f50f252b45197d0d6148a4abc3e37c7cd4cfdf03c955b57c25d53d924f835f",
	file: "node_modules/.cache/yozai/Yozai-Medium.ttf",
};
// Weight, address, checksum of the whole face.
const plexKr = (name, sha256) => ({
	url: `https://raw.githubusercontent.com/google/fonts/88729e1588acb77b1453390d2769f5a21bb22db1/ofl/ibmplexsanskr/IBMPlexSansKR-${name}.ttf`,
	sha256,
	file: `node_modules/.cache/korean/IBMPlexSansKR-${name}.ttf`,
});
const maruBuri = (name, sha256) => ({
	url: `https://cdn.jsdelivr.net/npm/@kfonts/maruburi@0.1.0/src/MaruBuri-${name}.ttf`,
	sha256,
	file: `node_modules/.cache/korean/MaruBuri-${name}.ttf`,
});
const korean = {
	"KoreanSerif-400": maruBuri(
		"Regular",
		"254abb4c131316e10a55e04495211f1df8cf68c9f58929375311a41af77c4b9b",
	),
	"KoreanSerif-700": maruBuri(
		"Bold",
		"092cb186de18d49adb55721257a63b33f0c9eebb3c7d495336082c3f1e7bdc0d",
	),
	"KoreanSans-400": plexKr(
		"Regular",
		"53750379270312368cf7641901f43a98dd892e3d9d5798cf25cdc245c85c71c0",
	),
	"KoreanSans-500": plexKr(
		"Medium",
		"4a7130f56ce50bf10f9d383f624e50bad2c80bebc63e51f4269ece2c7d919166",
	),
	"KoreanSans-600": plexKr(
		"SemiBold",
		"823c1956adf56c27c06b062725dfce23f266e4fd1366290f2957c8407482a817",
	),
	"KoreanSans-700": plexKr(
		"Bold",
		"9d82a8be5330f6d7b53121262867b402baca672eb69b852928f06d185d357f7d",
	),
};
const koreanList = "app/fonts/Korean.txt";
const hand = "app/fonts/MarginHand.woff2";
const handList = "app/fonts/MarginHand.txt";
const font = "app/fonts/KingHwaOldSong.woff2";
const list = "app/fonts/KingHwaOldSong.txt";

const walk = (dir) =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory()
			? walk(join(dir, entry.name))
			: /\.tsx?$/.test(entry.name)
				? [join(dir, entry.name)]
				: [],
	);

// Latin stays out, so letters and digits fall through to Spectral.
const wanted = new Set("，。、；：？！（）《》〈〉「」『』【】“”‘’—…·");
// Frex is also used in mixed-script names, language choices and side notes.
// Include punctuation, kana, Latin and symbols wherever the original has them.
const sans = new Set(wanted);
for (const file of [
	"data/cv.toml",
	"data/cv.zh.toml",
	"data/statement.zh.md",
	"messages/zh.json",
	"lib/language-hint.json",
	...["app", "components", "lib"].flatMap(walk),
]) {
	for (const char of readFileSync(file, "utf8")) {
		if (/\p{Script=Han}/u.test(char)) wanted.add(char);
		if (char >= " ") sans.add(char);
	}
}

// Every Korean syllable of the three languages of the site.
const hangul = [
	...new Set(
		[
			...["", ".zh", ".ja"].flatMap((locale) => [
				`data/cv${locale}.toml`,
				`data/statement${locale}.md`,
				`messages/${locale.slice(1) || "en"}.json`,
			]),
			"lib/language-hint.json",
			...["app", "components", "lib"].flatMap(walk),
		].flatMap((file) => readFileSync(file, "utf8").match(/[ㄱ-ㆎ가-힣]/gu) ?? []),
	),
]
	.sort()
	.join("");

// How long ago something was, which the browser says in its own words.
const ago = new Intl.RelativeTimeFormat("zh", { numeric: "auto" });
for (const unit of ["minute", "hour", "day", "week", "month", "year"]) {
	for (const count of [0, -1, -2, -9]) {
		for (const char of ago.format(count, unit)) {
			if (/\p{Script=Han}/u.test(char)) wanted.add(char);
			sans.add(char);
		}
	}
}

// Everything written in the margin, in three languages: notes, the facts of
// papers and patents, and the dates of the statements.
const notes = new Set("、。，：；（）？！「」…—");
for (let code = 32; code < 127; code++) notes.add(String.fromCharCode(code));
for (const locale of ["", ".zh", ".ja"]) {
	const cv = readFileSync(`data/cv${locale}.toml`, "utf8");
	const statement = readFileSync(`data/statement${locale}.md`, "utf8");
	const { publications } = JSON.parse(
		readFileSync(`messages/${locale.slice(1) || "en"}.json`, "utf8"),
	);
	const texts = [
		publications.acceptanceRate,
		...[...cv.matchAll(/<SideNote\b[^>]*>([\s\S]*?)<\/SideNote>/g)].map(
			([, text]) => text,
		),
		...[
			...cv.matchAll(/^(?:type|status|country|indexing|metadata) = (.+)$/gm),
		].map(([, text]) => text),
		...statement
			.split(/^## /m)
			.slice(1)
			.map((section) => section.trim().split(/\r?\n/).at(-1)),
	];
	// The face has no Hangul. Korean falls to the sans of the page.
	for (const char of texts.join(""))
		if (char >= " " && !/\p{Script=Hangul}/u.test(char)) notes.add(char);
}

// What stands at the top of the Chinese home page. These characters come in small
// files of their own, before the whole faces, so the first screen has its
// letters from the start.
const top = parse(readFileSync("data/cv.zh.toml", "utf8"));
const words = JSON.parse(readFileSync("messages/zh.json", "utf8"));
const every = (value) =>
	typeof value === "string"
		? value
		: value && typeof value === "object"
			? Object.values(value).map(every).join("")
			: "";
const han = (text) =>
	[...new Set(text)].filter((char) => /\p{Script=Han}/u.test(char));
const marks = "，。、；：？！（）《》“”…—";
const firstSong = [
	...new Set([...marks, ...han(top.hero.bio + every(top.news))]),
].sort();
const firstSans = [
	...new Set([
		...marks,
		...han(
			top.hero.bio +
				every(top.hero.location) +
				every([words.sections, words.actions, words.card, words.footer]) +
				"关于访问次",
		),
	]),
].sort();
// IBM Plex Sans JP lacks these two of the Japanese pages (閩南語, 粵語).
const japaneseGap = ["粵", "閩"];
const firstDir = "public/fonts/first";
const firstModule = "app/fonts/first.generated.ts";
const firstKey = createHash("sha256")
	.update(JSON.stringify([firstSong, firstSans, "400-700", japaneseGap]))
	.digest("hex")
	.slice(0, 16);
const firstIsCurrent =
	existsSync(firstModule) &&
	readFileSync(firstModule, "utf8").includes(firstKey);

const frexList = "app/fonts/FrexSansGB.txt";
const weights = ["Regular", "Medium", "SemiBold", "Bold"];
const frexFiles = weights.map((weight) => `FrexSansGB-${weight}.woff2`);
const checksum = (path) =>
	createHash("sha256").update(readFileSync(path)).digest("hex");

const built = new Set(
	existsSync(list) ? readFileSync(list, "utf8").trim() : "",
);
const missing = [...wanted].filter((char) => !built.has(char));

if (process.argv.includes("--check")) {
	if (missing.length) {
		console.error(
			`KingHwa OldSong lacks ${missing.join("")}. Run pnpm fonts:build.`,
		);
		process.exitCode = 1;
	} else {
		console.log(`KingHwa OldSong covers all ${wanted.size} characters.`);
	}
	const [text, ...hashes] = readFileSync(frexList, "utf8").split(/\r?\n/);
	const gaps = [...sans].filter((char) => !text.includes(char));
	if (gaps.length) {
		console.error(`Frex Sans GB needs ${gaps.join("")}. Run pnpm fonts:build.`);
		process.exitCode = 1;
	}
	for (const [index, file] of frexFiles.entries()) {
		if (checksum(join("app/fonts", file)) !== hashes[index]) {
			console.error(`Stale ${file}. Run pnpm fonts:build.`);
			process.exitCode = 1;
		}
	}
	const [written, hash] = readFileSync(handList, "utf8").split(/\r?\n/);
	const unwritten = [...notes].filter((char) => !written.includes(char));
	if (unwritten.length || checksum(hand) !== hash) {
		console.error(
			`${hand} needs ${unwritten.join("") || "a new subset"}. Run pnpm fonts:build.`,
		);
		process.exitCode = 1;
	}
	const [syllables, ...sums] = readFileSync(koreanList, "utf8").split(/\r?\n/);
	const unsaid = [...hangul].filter((char) => !syllables.includes(char));
	if (
		unsaid.length ||
		Object.keys(korean).some(
			(name, index) => checksum(`app/fonts/${name}.woff2`) !== sums[index],
		)
	) {
		console.error(
			`The Korean faces need ${unsaid.join("") || "a new subset"}. Run pnpm fonts:build.`,
		);
		process.exitCode = 1;
	}
	if (!firstIsCurrent) {
		console.error(
			"The fonts of the first screen are old. Run pnpm fonts:build.",
		);
		process.exitCode = 1;
	}
	if (!process.exitCode)
		console.log(
			"Frex Sans GB, the Korean faces and the hand of the margin are current.",
		);
	process.exit(process.exitCode ?? 0);
}

/** Runs a program of FontTools: the one on this computer, or uvx fetches it. */
function run(program, args) {
	const local = process.env[program.toUpperCase()];
	const { status, error } = spawnSync(
		local || "uvx",
		local ? args : ["--from", "fonttools[woff]==4.60.1", program, ...args],
		{ stdio: "inherit" },
	);
	if (error) throw error;
	if (status !== 0) process.exit(status ?? 1);
}

function subset(input, output, characters, ...options) {
	run("pyftsubset", [
		input,
		`--text=${characters}`,
		"--flavor=woff2",
		"--layout-features=*",
		...options,
		`--output-file=${output}`,
	]);
}

async function original({ url, sha256, file }) {
	if (!existsSync(file)) {
		const response = await fetch(url);
		if (!response.ok)
			throw new Error(`Font download failed: ${response.status}`);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, Buffer.from(await response.arrayBuffer()));
	}
	if (checksum(file) !== sha256)
		throw new Error(`${file} has an unexpected checksum. Delete it and retry.`);
	return file;
}

const handText = [...notes].sort().join("");
run("python", [
	"scripts/cut-margin-hand.py",
	await original(yozai),
	hand,
	handText,
]);
writeFileSync(handList, [handText, checksum(hand), ""].join("\n"));
console.log(`Wrote ${hand} with ${notes.size} characters.`);

const koreanNow = existsSync(koreanList) ? readFileSync(koreanList, "utf8") : "";
if (koreanNow.split(/\r?\n/)[0] !== hangul) {
	const sums = [];
	for (const [name, source] of Object.entries(korean)) {
		const output = `app/fonts/${name}.woff2`;
		// Changed copies must not carry the reserved names.
		subset(
			await original(source),
			output,
			hangul,
			"--name-IDs=0,1,2,3,4,5,6,13,14",
			"--obfuscate-names",
		);
		sums.push(checksum(output));
	}
	writeFileSync(koreanList, [hangul, ...sums, ""].join("\n"));
	console.log(`Wrote the Korean faces with ${hangul.length} syllables.`);
}

const sansText = [...sans].sort().join("");
const hashes = frexFiles.map((file) => {
	const output = join("app/fonts", file);
	subset(join("scripts/fonts", file), output, sansText, "--name-IDs=*");
	return checksum(output);
});
writeFileSync(frexList, [sansText, ...hashes, ""].join("\n"));
console.log("Wrote all four Frex Sans GB subsets.");

if (!firstIsCurrent) {
	rmSync(firstDir, { recursive: true, force: true });
	mkdirSync(firstDir, { recursive: true });
	const cut = (name, input, chars, ...options) => {
		const draft = join(firstDir, "draft.woff2");
		subset(input, draft, chars.join(""), ...options);
		const file = `${name}-${checksum(draft).slice(0, 8)}.woff2`;
		renameSync(draft, join(firstDir, file));
		return `/fonts/first/${file}`;
	};
	const song = cut("song", await original(kingHwa), firstSong);
	// All four: without its own weight a text takes the next one for the characters
	// in these files, and the right one for the others.
	const sans = [400, 500, 600, 700].map((weight, index) => [
		weight,
		cut(
			`sans-${weight}`,
			join("scripts/fonts", frexFiles[index]),
			firstSans,
			"--name-IDs=*",
		),
	]);
	const gap = cut("ja-500", join("scripts/fonts", frexFiles[1]), japaneseGap);
	writeFileSync(
		firstModule,
		[
			"// Written by scripts/build-zh-font.mjs. Do not edit.",
			`// ${firstKey}`,
			`export const firstSong = ${JSON.stringify(song)};`,
			"export const firstSans: [weight: number, file: string][] = [",
			...sans.map(
				([weight, file]) => `\t[${weight}, ${JSON.stringify(file)}],`,
			),
			"];",
			`export const japaneseGap = ${JSON.stringify(gap)};`,
			"",
		].join("\n"),
	);
	console.log(
		`Wrote the first screen: ${firstSong.length} and ${firstSans.length} characters.`,
	);
}

// Do not download or recompress OldSong when only the sans coverage changed.
if (!missing.length && built.size === wanted.size && existsSync(font))
	process.exit(0);

const chars = [...wanted].sort().join("");
subset(await original(kingHwa), font, chars);
writeFileSync(list, `${chars}\n`);
console.log(`Wrote ${font} with ${wanted.size} characters.`);
