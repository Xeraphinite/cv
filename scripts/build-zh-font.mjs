// Subset the Chinese faces without changing their glyph outlines.
// Run `pnpm fonts:build` after adding Chinese text. `--check` only reports gaps.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";

const source =
	"https://raw.githubusercontent.com/KonghaYao/chinese-free-web-font-storage/branch/packages/jhlst/fonts/%E4%BA%AC%E8%8F%AF%E8%80%81%E5%AE%8B%E4%BD%93v2.002.ttf";
const sha256 =
	"35d92af5ac4e9485e8e7749098e67211da5885d2697d95aea979fe4acd19ee2a";
const cache = "node_modules/.cache/kinghwa";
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
	...["app", "components", "lib"].flatMap(walk),
]) {
	for (const char of readFileSync(file, "utf8")) {
		if (/\p{Script=Han}/u.test(char)) wanted.add(char);
		if (char >= " ") sans.add(char);
	}
}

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
	if (!process.exitCode)
		console.log("All four Frex Sans GB subsets are current.");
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

const ttf = join(cache, "KingHwaOldSong.ttf");
if (!existsSync(ttf)) {
	const response = await fetch(source);
	if (!response.ok) throw new Error(`Font download failed: ${response.status}`);
	mkdirSync(cache, { recursive: true });
	writeFileSync(ttf, Buffer.from(await response.arrayBuffer()));
}
const digest = checksum(ttf);
if (digest !== sha256) {
	throw new Error(`${ttf} has an unexpected checksum. Delete it and retry.`);
}

const chars = [...wanted].sort().join("");
subset(ttf, font, chars);
writeFileSync(list, `${chars}\n`);
console.log(`Wrote ${font} with ${wanted.size} characters.`);
