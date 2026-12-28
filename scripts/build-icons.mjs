import {
	existsSync,
	readdirSync,
	readFileSync,
	watch,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const manifest = require("../package.json");
const prefixes = Object.keys({
	...manifest.dependencies,
	...manifest.devDependencies,
})
	.filter((name) => name.startsWith("@iconify-json/"))
	.map((name) => name.split("/")[1])
	.sort();
// Match complete IDs only, skipping prefix checks such as "twemoji:flag-".
const iconId = new RegExp(
	`\\b(?:${prefixes.join("|")}):[a-z0-9]+(?:-[a-z0-9]+)*(?![\\w-])`,
	"g",
);
const sources = ["app", "components", "data", "lib", "messages"];
const output = "lib/icons.generated.json";

// The same technical names appear in all three locales. Use ink-only marks
// so icons never need a white tile or a second image request.
function buildSkillIcons() {
	const simple = require("@iconify-json/simple-icons/icons.json");
	const mingcute = require("@iconify-json/mingcute/icons.json");
	function glyph(set, key) {
		const icon = set.icons[key];
		if (!icon) throw new Error(`Unknown mark: ${set.prefix}:${key}`);
		return { width: set.width, height: set.height, ...icon };
	}
	// SGLang's own mark (Apache-2.0), redrawn in one ink for small sizes.
	const sglang = {
		width: 640,
		height: 680,
		body: '<g fill="none" stroke="currentColor" stroke-width="46" transform="translate(22)"><circle cx="112.8" cy="316" r="82.5"/><circle cx="482.8" cy="113" r="82.5"/><path d="M482.9 195.5c0 87.5-103.3 175.1-206.7 175.1M195.3 316.5c67.3 0 134.6 100.5 134.6 201"/><rect x="237" y="517.5" width="185" height="131" rx="22"/></g>',
	};
	// Codex, from LobeHub icons (MIT). Simple Icons does not have it.
	const codex = {
		width: 24,
		height: 24,
		body: readFileSync(
			require.resolve("@lobehub/icons-static-svg/icons/codex.svg"),
			"utf8",
		)
			.replace(/^<svg[^>]*>(?:<title>.*?<\/title>)?/, '<g fill="currentColor">')
			.replace(/<\/svg>\s*$/, "</g>"),
	};
	// Small signs for the games in Trivia, on a grid of 24.
	const sign = (...paths) => ({
		width: 24,
		height: 24,
		body: `<g fill="currentColor" fill-rule="evenodd">${paths
			.map((d) => `<path d="${d}"/>`)
			.join("")}</g>`,
	});
	const tile = (x, y, width, height) =>
		`M${x} ${y}h${width}v${height}h-${width}Z`;
	const disc = (x, y, rx, ry = rx) =>
		`M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 -${2 * rx} 0Z`;
	const signs = {
		popn: sign(
			`M2.1 11A10 9.6 0 0 1 21.9 11Z${disc(8.4, 7.4, 1.5)}${disc(15.6, 7.4, 1.5)}`,
			tile(1.6, 12.4, 20.8, 1.7),
			"M2.4 15.5H21.6A10 7 0 0 1 2.4 15.5Z",
		),
		guitar: glyph(mingcute, "guitar-fill"),
		// Seen from the second player's side: the turntable is on the right.
		decks: sign(
			`${disc(18, 12, 5.3)}${disc(18, 12, 1.4)}`,
			[0.6, 3.6, 6.6, 9.6].map((x) => tile(x, 12.8, 2.2, 6)).join(""),
			[2.1, 5.1, 8.1].map((x) => tile(x, 5.2, 2.2, 6)).join(""),
		),
		panels: sign(
			[1.5, 7, 12.5, 18]
				.flatMap((y) => [1.5, 7, 12.5, 18].map((x) => tile(x, y, 4.5, 4.5)))
				.join(""),
		),
		knobs: sign(
			disc(4.2, 5.4, 3.4) + disc(19.8, 5.4, 3.4),
			[1.2, 6.9, 12.6, 18.3].map((x) => tile(x, 11.4, 4.5, 4.5)).join(""),
			tile(4, 18, 7, 3) + tile(13, 18, 7, 3),
		),
		// The crowned R of DJMAX RESPECT.
		djmax: sign(
			"M7.5 2.1 9.8 3.4 11.8 1.3 14.1 2.9 16.4 1V4.7L7.5 5.7Z",
			"M7.5 6.9 12.9 14.6 7.5 23.4ZM9 12.1V17.7L10.8 14.7Z",
			"M9 8.3 15.4 7.6 16.5 5.9V23L12.1 16.5 13.1 14.9 14.8 17.3V9.4L10.1 9.9Z",
		),
		// The tall 2 of the EZ2ON logo.
		ez2on: sign(
			"M4 1.5H20A2.5 2.5 0 0 1 22.5 4V20A2.5 2.5 0 0 1 20 22.5H4A2.5 2.5 0 0 1 1.5 20V4A2.5 2.5 0 0 1 4 1.5ZM7.3 3.8V6.6H14V10.7H9.3L7.3 12.7V20.2H16.8V17.4H10V13.4H14.8L16.8 11.4V5.8L14.8 3.8Z",
		),
		tablet: glyph(simple, "osu"),
		arcaea: sign(
			"M12 1 23 12 12 23 1 12ZM12 4.6 4.6 12 12 19.4 19.4 12Z",
			"M12 8 16 12 12 16 8 12Z",
		),
		record: glyph(mingcute, "disc-fill"),
		clapper: glyph(mingcute, "clapperboard-fill"),
		kirby: sign(
			`${disc(12, 10.8, 8.2)}${disc(9.8, 9, 1.1, 2.4)}${disc(14.2, 9, 1.1, 2.4)}${disc(12, 13.6, 1.3, 1)}`,
			disc(3.4, 11.6, 2.7, 2.2),
			disc(20.6, 9.6, 2.7, 2.2),
			disc(6.9, 19.7, 4.6, 2.8),
			disc(17.1, 19.7, 4.6, 2.8),
		),
		racer: glyph(mingcute, "rocket-fill"),
		parasol: glyph(mingcute, "umbrella-2-fill"),
		switch2: glyph(mingcute, "nintendo-switch-fill"),
		otome: glyph(mingcute, "heart-fill"),
		mathis: glyph(mingcute, "book-2-fill"),
	};
	const marks = {
		...signs,
		Codex: codex,
		"Claude Code": glyph(simple, "claudecode"),
		Typography: glyph(mingcute, "font-size-fill"),
		"Graphic Design": glyph(mingcute, "vector-bezier-2-fill"),
		"UI/UX Design": glyph(mingcute, "cursor-3-fill"),
		Python: glyph(simple, "python"),
		Rust: glyph(simple, "rust"),
		JavaScript: glyph(simple, "javascript"),
		TypeScript: glyph(simple, "typescript"),
		CLI: glyph(mingcute, "terminal-box-fill"),
		Docker: glyph(simple, "docker"),
		Kubernetes: glyph(simple, "kubernetes"),
		vLLM: glyph(simple, "vllm"),
		SGLang: sglang,
		PyTorch: glyph(simple, "pytorch"),
		CUDA: glyph(simple, "nvidia"),
		Figma: glyph(simple, "figma"),
		"Next.js": glyph(simple, "nextdotjs"),
		React: glyph(simple, "react"),
		"Tailwind CSS": glyph(simple, "tailwindcss"),
		Vite: glyph(simple, "vite"),
		PWA: glyph(simple, "pwa"),
		Node: glyph(simple, "nodedotjs"),
		PostgreSQL: glyph(simple, "postgresql"),
	};
	const target = "lib/skill-icons.generated.json";
	const json = `${JSON.stringify(marks, null, "\t")}\n`;
	if (
		!existsSync(target) ||
		readFileSync(target, "utf8").replaceAll("\r\n", "\n") !== json
	) {
		writeFileSync(target, json);
	}
}

function isSource(file) {
	return (
		/\.(?:[jt]sx?|toml|json|mdx?)$/.test(file) &&
		!file.endsWith(".generated.json")
	);
}

// Include IDs from data and MDX as well as components, including hover states.
function buildIcons() {
	buildSkillIcons();
	const ids = new Set();
	for (const dir of sources) {
		for (const file of readdirSync(dir, {
			recursive: true,
			withFileTypes: true,
		})) {
			if (!file.isFile() || !isSource(file.name)) continue;
			const text = readFileSync(join(file.parentPath, file.name), "utf8");
			for (const id of text.match(iconId) ?? []) ids.add(id);
		}
	}

	const sets = {};
	for (const id of [...ids].sort()) {
		const [prefix, name] = id.split(":");
		const { icons, aliases, width, height } = require(
			`@iconify-json/${prefix}/icons.json`,
		);
		const { name: title, author, license } = require(
			`@iconify-json/${prefix}/info.json`,
		);
		const set = (sets[prefix] ??= {
			prefix,
			width,
			height,
			info: { name: title, author, license },
			icons: {},
			aliases: {},
		});
		let key = name;
		while (aliases?.[key]) {
			set.aliases[key] = aliases[key];
			key = aliases[key].parent;
		}
		if (!icons[key]) throw new Error(`Unknown icon: ${id}`);
		set.icons[key] = icons[key];
	}

	const json = `${JSON.stringify(sets, null, "\t")}\n`;
	if (
		!existsSync(output) ||
		readFileSync(output, "utf8").replaceAll("\r\n", "\n") !== json
	) {
		writeFileSync(output, json);
		console.log(`Bundled ${ids.size} local icons`);
	}
}

export function watchIcons() {
	buildIcons();
	let timer;
	for (const dir of sources) {
		watch(dir, { persistent: false, recursive: true }, (_, file) => {
			if (file && !isSource(file)) return;
			clearTimeout(timer);
			timer = setTimeout(() => {
				try {
					buildIcons();
				} catch (error) {
					console.error("Keeping previous icons.", error);
				}
			}, 150);
		});
	}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) buildIcons();
