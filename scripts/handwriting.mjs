/*
 * Records handwriting on an iPad for the instant photo. It serves one page on the
 * local network, with the photo as paper, and keeps every stroke with its order,
 * speed and pressure in data/handwriting. Run `pnpm handwriting`, open the printed
 * address and write. The address holds a random word, so only its owner can save.
 * The site gets the strokes from lib/handwriting.generated.json, which is written
 * when the page says it is done, and by `pnpm handwriting --build`.
 */
import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { networkInterfaces } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inkLine, inkShape, inkTimes, thinLine } from "../lib/ink.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const folder = join(root, "data/handwriting");
const port = Number(process.env.PORT ?? 3217);
const word = process.env.WORD ?? randomBytes(4).toString("hex");
const keys = new Set(["all", "zh", "en", "ja"]);
const files = {
	"": ["scripts/handwriting.html", "text/html; charset=utf-8"],
	"photo.webp": ["public/images/avatar/portrait-instant.webp", "image/webp"],
	"print-grain.svg": ["public/images/print-grain.svg", "image/svg+xml"],
};

/** The print looks as it does on the site, because it has the same rules. */
async function printStyles() {
	const css = await readFile(join(root, "app/globals.css"), "utf8");
	const from = css.indexOf("\n.cv-instant-print {");
	const to = css.indexOf("/* What the owner wrote on the print", from);
	if (from < 0 || to < 0) throw new Error("the rules of the print are gone");
	return css
		.slice(from, to)
		.replaceAll("/images/print-grain.svg", "print-grain.svg");
}

/** Draws every recording as shapes on a print that is 1000 wide. */
async function build() {
	const writings = {};
	for (const file of (await readdir(folder)).sort()) {
		const { key, strokes } = JSON.parse(
			await readFile(join(folder, file), "utf8"),
		);
		if (strokes.length === 0) continue;
		const times = inkTimes(strokes);
		writings[key] = strokes.map(({ points, size, color }, i) => {
			const large = points.map(([x, y, ...rest]) => [
				x * 1000,
				y * 1000,
				...rest,
			]);
			const way = thinLine(inkLine(large, size * 1000), 0.3);
			const shape = inkShape(way);
			// A dot is a line too short to see, or its mask would stay empty.
			if (way.length === 1) way.push({ ...way[0], x: way[0].x + 0.1 });
			const widest = Math.max(...way.map(({ width }) => width));
			const short = (path) =>
				path.replace(
					/-?\d+\.\d+/g,
					(value) => `${Math.round(value * 10) / 10}`,
				);
			return {
				d: short(shape),
				way: short(
					`M${way.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`,
				),
				width: Math.ceil(widest * 1.25),
				color,
				...times[i],
			};
		});
	}
	const text = `${JSON.stringify(writings)}\n`;
	await writeFile(join(root, "lib/handwriting.generated.json"), text);
	console.log("BUILT", Object.keys(writings).join(" "), text.length, "bytes");
}

async function read(request) {
	let text = "";
	for await (const part of request) {
		text += part;
		if (text.length > 4_000_000) throw new Error("too large");
	}
	return JSON.parse(text);
}

/** Keeps only what a recording is made of. */
function clean({ key, color, size, strokes }) {
	if (!keys.has(key)) throw new Error("unknown text");
	const number = (value) => {
		if (!Number.isFinite(value)) throw new Error("not a number");
		return Math.round(value * 1e4) / 1e4;
	};
	return {
		key,
		color: /^#[0-9a-f]{6}$/.test(color) ? color : "#17161a",
		size: number(size),
		strokes: strokes.slice(0, 400).map((stroke) => ({
			color: /^#[0-9a-f]{6}$/.test(stroke.color) ? stroke.color : "#17161a",
			size: number(stroke.size),
			pen: stroke.pen === true,
			points: stroke.points.slice(0, 8000).map((point) => {
				if (point.length !== 4) throw new Error("not a point");
				return point.map(number);
			}),
		})),
	};
}

const server = createServer(async (request, response) => {
	const { pathname } = new URL(request.url ?? "/", "http://local");
	const [, given, name = ""] = pathname.split("/");
	const end = (status, body, type = "text/plain; charset=utf-8") =>
		response
			.writeHead(status, { "content-type": type, "cache-control": "no-store" })
			.end(body);
	if (given !== word) return end(404, "not here");
	try {
		if (request.method === "POST" && name === "save") {
			const recording = clean(await read(request));
			await mkdir(folder, { recursive: true });
			await writeFile(
				join(folder, `photo.${recording.key}.json`),
				`${JSON.stringify(recording)}\n`,
			);
			console.log(`SAVED ${recording.key} ${recording.strokes.length} strokes`);
			return end(200, "ok");
		}
		if (request.method === "POST" && name === "done") {
			await build();
			console.log("DONE");
			return end(200, "ok");
		}
		if (name === "print.css") return end(200, await printStyles(), "text/css");
		if (name === "ink.js") {
			const code = await readFile(join(root, "lib/ink.ts"), "utf8");
			return end(200, stripTypeScriptTypes(code), "text/javascript");
		}
		if (/^photo\.(all|zh|en|ja)\.json$/.test(name)) {
			const saved = await readFile(join(folder, name)).catch(() => null);
			return saved ? end(200, saved, "application/json") : end(404, "none yet");
		}
		if (Object.hasOwn(files, name)) {
			const [file, type] = files[name];
			return end(200, await readFile(join(root, file)), type);
		}
		return end(404, "not here");
	} catch (error) {
		console.log("REFUSED", error.message);
		return end(400, error.message);
	}
});

if (process.argv.includes("--build")) await build();
else
	server.listen(port, "0.0.0.0", () => {
		for (const addresses of Object.values(networkInterfaces()))
			for (const { family, internal, address } of addresses ?? [])
				if (family === "IPv4" && !internal)
					console.log(`http://${address}:${port}/${word}/`);
	});
