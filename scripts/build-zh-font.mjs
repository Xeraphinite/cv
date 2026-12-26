// Builds app/fonts/KingHwaOldSong.woff2 with the Chinese characters this site uses.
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
for (const file of [
	"data/cv.toml",
	"data/cv.zh.toml",
	"data/statement.zh.md",
	"messages/zh.json",
	...["app", "components", "lib"].flatMap(walk),
]) {
	for (const char of readFileSync(file, "utf8")) {
		if (/\p{Script=Han}/u.test(char)) wanted.add(char);
	}
}

const built = new Set(
	existsSync(list) ? readFileSync(list, "utf8").trim() : "",
);
const missing = [...wanted].filter((char) => !built.has(char));

if (process.argv.includes("--check")) {
	if (missing.length) {
		console.error(
			`KingHwa OldSong lacks ${missing.join("")}. Run pnpm fonts:build.`,
		);
		process.exit(1);
	}
	console.log(`KingHwa OldSong covers all ${wanted.size} characters.`);
	process.exit(0);
}

const ttf = join(cache, "KingHwaOldSong.ttf");
if (!existsSync(ttf)) {
	const response = await fetch(source);
	if (!response.ok) throw new Error(`Font download failed: ${response.status}`);
	mkdirSync(cache, { recursive: true });
	writeFileSync(ttf, Buffer.from(await response.arrayBuffer()));
}
const digest = createHash("sha256").update(readFileSync(ttf)).digest("hex");
if (digest !== sha256) {
	throw new Error(`${ttf} has an unexpected checksum. Delete it and retry.`);
}

const chars = [...wanted].sort().join("");
writeFileSync(list, `${chars}\n`);
const { status, error } = spawnSync(
	"uvx",
	[
		"--from",
		"fonttools[woff]==4.60.1",
		"pyftsubset",
		ttf,
		`--text-file=${list}`,
		"--flavor=woff2",
		"--layout-features=*",
		`--output-file=${font}`,
	],
	{ stdio: "inherit" },
);
if (error) throw error;
if (status) process.exit(status);
console.log(`Wrote ${font} with ${wanted.size} characters.`);
