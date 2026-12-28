// Writes `public/licenses.txt`: what the website is made of, with the notices that
// the licenses ask for. `pnpm build` runs this. It follows the imports from `app/`,
// so a package that no page uses is not listed. Fonts, icons and data are listed
// in `data/licenses.json`, because no import tells what they are.
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const output = join(root, "public/licenses.txt");
const read = (file) => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const readJson = (file) => JSON.parse(read(file));

/** Only runs on the server or while building, so no visitor gets a copy. */
const NOT_SENT = new Set([
	"@parcel/watcher",
	"@swc/core",
	"linkedom",
	"server-only",
	"sharp",
]);
/** What these depend on is inside them, or stays on the computer that builds. */
const WHOLE = new Set(["next", "tailwindcss"]);
const IMPORT =
	/(?:\bfrom\s*|\bimport\s*\(?\s*|@import\s+(?:url\()?)["']([^"'\n]+)["']/g;
const ENDINGS = ["", ".ts", ".tsx", ".mjs", ".js", ".css", "/index.ts"];

const isFile = (file) => existsSync(file) && statSync(file).isFile();
const walk = (dir) =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
	);

/** The packages that the code of the site names. */
function importedPackages() {
	const seen = new Set();
	const packages = new Set();
	const waiting = walk(join(root, "app")).filter((file) =>
		/\.(tsx?|css)$/.test(file),
	);
	while (waiting.length) {
		const file = waiting.pop();
		if (seen.has(file)) continue;
		seen.add(file);
		if (!/\.(tsx?|mjs|js|css)$/.test(file)) continue;
		// webpack reads notes inside `import()`, before the name.
		const code = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
		for (const [, name] of code.matchAll(IMPORT)) {
			if (/^[.]|^@\//.test(name)) {
				const base = name.startsWith("@/")
					? join(root, name.slice(2))
					: resolve(dirname(file), name);
				const found = ENDINGS.map((end) => base + end).find(isFile);
				if (found) waiting.push(found);
			} else if (!/^(node:|https?:)/.test(name)) {
				packages.add(/^(@[^/]+\/[^/]+|[^/]+)/.exec(name)[1]);
			}
		}
	}
	return [...packages].filter((name) => !builtinModules.includes(name));
}

/** The folder of a package as the file at `from` finds it. */
function folderOf(name, from) {
	for (let dir = from; ; dir = dirname(dir)) {
		const folder = join(dir, "node_modules", name);
		if (existsSync(join(folder, "package.json"))) return realpathSync(folder);
		if (dir === dirname(dir)) return;
	}
}

const personOf = (person) =>
	typeof person === "string"
		? person.replace(/\s*[<(].*$/, "")
		: (person?.name ?? "");

function noticeOf(folder, about) {
	const files = readdirSync(folder)
		.filter((file) => /^(licen[cs]e|copying|notice)(\.(md|txt))?$/i.test(file))
		.sort();
	const text = files
		.map((file) => read(join(folder, file)).trim())
		.join("\n\n");
	if (text) return text;
	const author = personOf(about.author) || `the authors of ${about.name}`;
	return `Copyright (c) ${author}. Licensed under ${about.license}.`;
}

function collectPackages() {
	const found = new Map();
	// Tailwind writes the first lines of the style sheet, and nothing imports it.
	const waiting = ["tailwindcss", ...importedPackages()].map((name) => [
		name,
		root,
	]);
	while (waiting.length) {
		const [name, from] = waiting.pop();
		const folder = folderOf(name, from);
		if (!folder || found.has(folder)) continue;
		if (NOT_SENT.has(name) || name.startsWith("@types/")) continue;
		const about = readJson(join(folder, "package.json"));
		found.set(folder, {
			name: about.name,
			version: about.version,
			license: about.license?.type ?? about.license ?? "see below",
			notice: noticeOf(folder, about),
		});
		if (WHOLE.has(name)) continue;
		for (const next of Object.keys(about.dependencies ?? {})) {
			waiting.push([next, folder]);
		}
	}
	return [...found.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

const line = "-".repeat(72);
const others = readJson(join(root, "data/licenses.json"));

/** The same words stand here once, with everything that they apply to. */
function group(packages) {
	const byNotice = new Map();
	for (const one of packages) {
		const key = one.notice.replace(/\s+/g, " ");
		byNotice.set(key, [...(byNotice.get(key) ?? []), one]);
	}
	return [...byNotice.values()].map((list) =>
		[
			line,
			...list.map(
				({ name, version, license }) => `${name} ${version} (${license})`,
			),
			"",
			list[0].notice,
		].join("\n"),
	);
}

const packages = collectPackages();
const texts = others.texts.map(({ name, file, from }) => {
	const text = read(join(root, file));
	const start = text.indexOf(from);
	if (start < 0) throw new Error(`${file} has no "${from}"`);
	return `${line}\n${name}\n\n${text.slice(start).trim()}`;
});
const sections = others.sections.map(({ title, items }) =>
	[
		title.toUpperCase(),
		...items.map(({ name, by, license, url, note }) =>
			[name, by, license, url, note]
				.filter(Boolean)
				.map((part, index) => (index ? `  ${part}` : part))
				.join("\n"),
		),
	].join("\n\n"),
);

mkdirSync(dirname(output), { recursive: true });
writeFileSync(
	output,
	`${[others.intro, ...sections, "SOFTWARE", ...group(packages), "THE LICENSES NAMED ABOVE", ...texts].join("\n\n")}\n`,
);
console.log(`Wrote the licenses of ${packages.length} packages`);
