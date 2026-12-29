/**
 * Brings Spectral and IBM Plex Sans from Google Fonts into the repository, as
 * Google cuts them. Run `pnpm fonts:latin` only to update them: a build must not
 * need Google. Its answer sometimes has file addresses without an ending, which
 * `next/font/google` cannot read, and then the whole build stopped.
 */
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const directory = "public/fonts/latin";
const moduleFile = "app/fonts/latin.generated.ts";
const subsets = new Set(["latin", "latin-ext"]);
const families = [
	{
		name: "Spectral",
		query: "Spectral:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700",
	},
	{ name: "IBM Plex Sans", query: "IBM+Plex+Sans:wght@400;500;600;700" },
];
/** On every first screen. The others come when a text needs them. */
const first = ["Spectral normal 400 latin", "IBM Plex Sans normal 400 latin"];
// Google sends woff2 only to a browser that knows it, and to a Mac without hints.
const headers = {
	"User-Agent":
		"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36",
};
const get = async (address) => {
	const answer = await fetch(address, { headers });
	if (!answer.ok) throw new Error(`${answer.status} for ${address}`);
	return answer;
};

rmSync(directory, { recursive: true, force: true });
mkdirSync(directory, { recursive: true });

const faces = [];
for (const { name, query } of families) {
	const css = await (
		await get(`https://fonts.googleapis.com/css2?family=${query}`)
	).text();
	for (const [, subset, body] of css.matchAll(
		/\/\* ([\w-]+) \*\/\s*@font-face \{([^}]*)\}/g,
	)) {
		if (!subsets.has(subset)) continue;
		const of = (property) =>
			new RegExp(`${property}: ([^;]+);`).exec(body)[1].trim();
		faces.push({
			name,
			subset,
			style: of("font-style"),
			weight: of("font-weight"),
			range: of("unicode-range").replaceAll(" ", ""),
			address: /url\(([^)]+)\)/.exec(body)[1],
		});
	}
}

// The weights of IBM Plex Sans share one variable file.
const files = new Map();
await Promise.all(
	[...new Set(faces.map(({ address }) => address))].map(async (address) => {
		const data = Buffer.from(await (await get(address)).arrayBuffer());
		const { name, style, weight, subset } = faces.find(
			(face) => face.address === address,
		);
		const isShared =
			faces.filter((face) => face.address === address).length > 1;
		const hash = createHash("sha256").update(data).digest("hex").slice(0, 8);
		const file = `${[
			name.toLowerCase().replaceAll(" ", "-"),
			...(isShared ? [] : [weight]),
			...(style === "italic" ? ["italic"] : []),
			subset,
			hash,
		].join("-")}.woff2`;
		writeFileSync(join(directory, file), data);
		files.set(address, `/fonts/latin/${file}`);
	}),
);

const css = faces.map(
	({ name, style, weight, range, address }) =>
		`@font-face{font-family:"${name}";font-style:${style};font-weight:${weight};font-display:swap;src:url(${files.get(address)})format("woff2");unicode-range:${range}}`,
);
const firstFiles = faces
	.filter(({ name, style, weight, subset }) =>
		first.includes(`${name} ${style} ${weight} ${subset}`),
	)
	.map(({ address }) => files.get(address));
writeFileSync(
	moduleFile,
	[
		"// Written by scripts/build-latin-font.mjs. Do not edit.",
		`export const latinFirst = ${JSON.stringify(firstFiles)};`,
		"export const latinFaces = [",
		...css.map((face) => `\t${JSON.stringify(face)},`),
		'].join("");',
		"",
	].join("\n"),
);
console.log(`Wrote ${files.size} files for ${faces.length} faces.`);
