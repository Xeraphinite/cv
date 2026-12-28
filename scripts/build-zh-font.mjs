// Subset the Chinese faces and the hand of the margin without changing their
// glyph outlines. Run `pnpm fonts:build` after adding Chinese text or a note. `--check` only reports gaps.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

const kingHwa = {
	url: "https://raw.githubusercontent.com/KonghaYao/chinese-free-web-font-storage/branch/packages/jhlst/fonts/%E4%BA%AC%E8%8F%AF%E8%80%81%E5%AE%8B%E4%BD%93v2.002.ttf",
	sha256: "35d92af5ac4e9485e8e7749098e67211da5885d2697d95aea979fe4acd19ee2a",
	file: "node_modules/.cache/kinghwa/KingHwaOldSong.ttf",
};
const wakaisho = {
	url: "https://github.com/BridgeRiver/BRWakaishotai/releases/download/v1.0/BRWakaisho-Medium.ttf",
	sha256: "41307dfd62ea7b68f6c63d846134ba6926ccfb4b00034e4b3d9cac8e99ea431b",
	file: "node_modules/.cache/wakaisho/BRWakaisho-Medium.ttf",
};
const hand = "app/fonts/BRWakaisho.woff2";
const handList = "app/fonts/BRWakaisho.txt";
const tipsHand = "app/fonts/BRWakaishoTips.woff2";
const tipsList = "app/fonts/BRWakaishoTips.txt";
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

// Everything written in the margin, in three languages: notes, the facts of
// papers and patents, and the dates of the statements. What only the tooltips
// say has a file of its own, which few visits load.
const languageHint = JSON.parse(readFileSync("lib/language-hint.json", "utf8"));
const notes = new Set("、。，：；（）？！「」…—");
const tips = new Set();
for (let code = 32; code < 127; code++) notes.add(String.fromCharCode(code));
for (const locale of ["", ".zh", ".ja"]) {
	const cv = readFileSync(`data/cv${locale}.toml`, "utf8");
	const statement = readFileSync(`data/statement${locale}.md`, "utf8");
	const { card, full, publications, tooltips } = JSON.parse(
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
	const said = [
		card.note,
		full.description,
		full.top,
		...Object.values(languageHint[locale.slice(1) || "en"]),
		...Object.values(tooltips).flatMap((group) => Object.values(group)),
		...[...cv.matchAll(/\b(?:description = |note=)"([^"]*)"/g)].map(
			([, text]) => text,
		),
	];
	// The face has no Hangul. Korean falls to the sans of the page.
	const add = (set, text) => {
		for (const char of text)
			if (char >= " " && !/\p{Script=Hangul}/u.test(char)) set.add(char);
	};
	add(notes, texts.join(""));
	add(tips, said.join(""));
}
for (const char of notes) tips.delete(char);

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
	for (const [file, textFile, set] of [
		[hand, handList, notes],
		[tipsHand, tipsList, tips],
	]) {
		const [written, hash] = readFileSync(textFile, "utf8").split(/\r?\n/);
		const unwritten = [...set].filter((char) => !written.includes(char));
		if (unwritten.length || checksum(file) !== hash) {
			console.error(
				`${file} needs ${unwritten.join("") || "a new subset"}. Run pnpm fonts:build.`,
			);
			process.exitCode = 1;
		}
	}
	if (!process.exitCode)
		console.log("Frex Sans GB and BR Wakaisho subsets are current.");
	process.exit(process.exitCode ?? 0);
}

function subset(input, output, characters, ...options) {
	const command = process.env.PYFTSUBSET || "uvx";
	const args = process.env.PYFTSUBSET
		? []
		: ["--from", "fonttools[woff]==4.60.1", "pyftsubset"];
	const { status, error } = spawnSync(
		command,
		[
			...args,
			input,
			`--text=${characters}`,
			"--flavor=woff2",
			"--layout-features=*",
			...options,
			`--output-file=${output}`,
		],
		{ stdio: "inherit" },
	);
	if (error) throw error;
	if (status !== 0) process.exit(status ?? 1);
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

for (const [file, textFile, set] of [
	[hand, handList, notes],
	[tipsHand, tipsList, tips],
]) {
	const text = [...set].sort().join("");
	subset(await original(wakaisho), file, text, "--name-IDs=*");
	writeFileSync(textFile, [text, checksum(file), ""].join("\n"));
	console.log(`Wrote ${file} with ${set.size} characters.`);
}

const sansText = [...sans].sort().join("");
const hashes = frexFiles.map((file) => {
	const output = join("app/fonts", file);
	subset(join("scripts/fonts", file), output, sansText, "--name-IDs=*");
	return checksum(output);
});
writeFileSync(frexList, [sansText, ...hashes, ""].join("\n"));
console.log("Wrote all four Frex Sans GB subsets.");

// Do not download or recompress OldSong when only the sans coverage changed.
if (!missing.length && built.size === wanted.size && existsSync(font))
	process.exit(0);

const chars = [...wanted].sort().join("");
subset(await original(kingHwa), font, chars);
writeFileSync(list, `${chars}\n`);
console.log(`Wrote ${font} with ${wanted.size} characters.`);
