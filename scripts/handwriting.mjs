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
import sharp from "sharp";
import {
	adaptiveInk,
	inkLine,
	inkShape,
	inkTimes,
	thinLine,
} from "../lib/ink.ts";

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

/**
 * The light places of the print, where adaptive ink is black: the paper around the
 * photo, and what is bright in the photo. It looks at the light around a place and
 * not at every leaf, so a letter does not break into spots.
 */
async function lightPlaces() {
	// The window of the photo on a print that is 1000 wide, see .cv-instant-print.
	const [left, top, width] = [48, 48, 904];
	const height = width / 1.03;
	const cell = 8;
	const columns = Math.round(width / cell);
	const rows = Math.round(height / cell);
	const { data } = await sharp(join(root, files["photo.webp"][0]))
		.resize(columns, rows, { fit: "fill" })
		.removeAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const linear = (value) =>
		value <= 10.3 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4;
	let light = Array.from(
		{ length: columns * rows },
		(_, i) =>
			0.2126 * linear(data[i * 3]) +
			0.7152 * linear(data[i * 3 + 1]) +
			0.0722 * linear(data[i * 3 + 2]),
	);
	const at = (x, y) =>
		light[
			Math.min(rows - 1, Math.max(0, y)) * columns +
				Math.min(columns - 1, Math.max(0, x))
		];
	for (let pass = 0; pass < 9; pass++)
		light = light.map((_, i) => {
			const [x, y] = [i % columns, Math.floor(i / columns)];
			let sum = 0;
			for (const [dx, a] of [
				[-1, 1],
				[0, 2],
				[1, 1],
			])
				for (const [dy, b] of [
					[-1, 1],
					[0, 2],
					[1, 1],
				])
					sum += a * b * at(x + dx, y + dy);
			return sum / 16;
		});
	// White ink stays on what is neither dark nor light, as wood and red flowers:
	// a change in the middle of a letter is worse than a little less contrast.
	const limit = 0.4;
	// Walks around every light place, with the light on the same side.
	const next = new Map();
	const spot = (x, y) =>
		x < 0 || y < 0 || x >= columns || y >= rows ? 0 : at(x, y);
	const cross = (ax, ay, bx, by) => {
		const [a, b] = [spot(ax, ay), spot(bx, by)];
		const t = (limit - a) / (b - a);
		return [
			Math.round((left + (ax + (bx - ax) * t + 0.5) * cell) * 10) / 10,
			Math.round((top + (ay + (by - ay) * t + 0.5) * cell) * 10) / 10,
		];
	};
	for (let y = -1; y < rows; y++)
		for (let x = -1; x < columns; x++) {
			const corners = [
				[x, y],
				[x + 1, y],
				[x + 1, y + 1],
				[x, y + 1],
			];
			const isLight = corners.map(([cx, cy]) => spot(cx, cy) > limit);
			const [into, out] = [[], []];
			for (let side = 0; side < 4; side++) {
				const other = (side + 1) % 4;
				if (isLight[side] === isLight[other]) continue;
				(isLight[side] ? out : into).push(
					cross(...corners[side], ...corners[other]),
				);
			}
			for (let i = 0; i < out.length; i++) next.set(`${out[i]}`, into[i]);
		}
	const loops = [];
	while (next.size) {
		let [key] = next.keys();
		const loop = [];
		while (next.has(key)) {
			const place = next.get(key);
			next.delete(key);
			loop.push(place);
			key = `${place}`;
		}
		let area = 0;
		for (let i = 0; i < loop.length; i++) {
			const [a, b] = [loop[i], loop[(i + 1) % loop.length]];
			area += (a[0] * b[1] - b[0] * a[1]) / 2;
		}
		// Smaller than a letter: not worth a change of ink.
		if (Math.abs(area) > 6000) loops.push(loop);
	}
	const line = (loop) =>
		thinLine(
			loop.map(([x, y]) => ({ x, y, width: 0 })),
			1,
		)
			.map(({ x, y }) => `${Math.round(x)} ${Math.round(y)}`)
			.join("L");
	const [right, bottom] = [left + width, Math.round(top + height)];
	return {
		// No white below the black on the paper: it would shine through the edges.
		window: `M${left - 1} ${top - 1}H${right + 1}V${bottom + 1}H${left - 1}Z`,
		paper: `M0 0H1000V1096H0ZM${left} ${top}V${bottom}H${right}V${top}Z`,
		photo: loops.map((loop) => `M${line(loop)}Z`).join(""),
	};
}

/** Draws every recording as shapes on a print that is 1000 wide. */
async function build() {
	const writings = {};
	for (const file of (await readdir(folder)).sort()) {
		const { key, tempo, strokes } = JSON.parse(
			await readFile(join(folder, file), "utf8"),
		);
		if (strokes.length === 0) continue;
		const times = inkTimes(strokes, tempo);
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
	const text = `${JSON.stringify({ light: await lightPlaces(), writings })}\n`;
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

const ink = (color) =>
	/^#[0-9a-f]{6}$/.test(color) ? color : adaptiveInk.name;

/** Keeps only what a recording is made of. */
function clean({ key, color, size, tempo = 1, strokes }) {
	if (!keys.has(key)) throw new Error("unknown text");
	const number = (value) => {
		if (!Number.isFinite(value)) throw new Error("not a number");
		return Math.round(value * 1e4) / 1e4;
	};
	const within = (value, least, most) =>
		Math.min(most, Math.max(least, number(value)));
	return {
		key,
		color: ink(color),
		size: number(size),
		tempo: within(tempo, 0.25, 4),
		strokes: strokes.slice(0, 400).map((stroke) => ({
			color: ink(stroke.color),
			size: number(stroke.size),
			pen: stroke.pen === true,
			speed: within(stroke.speed ?? 1, 0.1, 8),
			pause: within(stroke.pause ?? 0, 0, 3000),
			// Which block it belongs to, once the owner has changed the order.
			...(Number.isInteger(stroke.block) && { block: stroke.block }),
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
		if (name === "light.json")
			return end(200, JSON.stringify(await lightPlaces()), "application/json");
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
