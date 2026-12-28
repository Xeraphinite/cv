// Traces the skill logos for the solid models: `node scripts/build-marks.mjs`.
// Run it after a logo changes in `scripts/build-icons.mjs`.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const icons = JSON.parse(
	readFileSync("lib/skill-icons.generated.json", "utf8"),
);
const output = "lib/dot-model/marks.generated.json";
const SIZE = 640;
const TOLERANCE = 1.7;
/** The longest side of a logo in model units. */
const SPAN = 2.8;

/** Border loops of a mask, found by walking along the pixel edges. */
function borders(mask, width, height) {
	const at = (x, y) =>
		x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x];
	const next = new Map();
	const add = (from, to) => {
		const key = from.join();
		if (!next.has(key)) next.set(key, []);
		next.get(key).push(to);
	};
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (!at(x, y)) continue;
			if (!at(x, y - 1)) add([x + 1, y], [x, y]);
			if (!at(x - 1, y)) add([x, y], [x, y + 1]);
			if (!at(x, y + 1)) add([x, y + 1], [x + 1, y + 1]);
			if (!at(x + 1, y)) add([x + 1, y + 1], [x + 1, y]);
		}
	}
	const loops = [];
	for (const [start, ends] of next) {
		while (ends.length) {
			const loop = [];
			let point = start.split(",").map(Number);
			do {
				loop.push(point);
				point = next.get(point.join()).pop();
			} while (point.join() !== start);
			loops.push(loop);
		}
	}
	return loops;
}

const area = (loop) =>
	loop.reduce((sum, [x, y], i) => {
		const [nextX, nextY] = loop[(i + 1) % loop.length];
		return sum + x * nextY - nextX * y;
	}, 0) / 2;

const smooth = (loop, reach = 2) =>
	loop.map((_, i) => {
		let x = 0;
		let y = 0;
		for (let step = -reach; step <= reach; step++) {
			const point = loop[(i + step + loop.length) % loop.length];
			x += point[0];
			y += point[1];
		}
		return [x / (2 * reach + 1), y / (2 * reach + 1)];
	});

/** Douglas-Peucker on a closed loop. */
function simplify(loop) {
	const visit = (points) => {
		const [ax, ay] = points[0];
		const [bx, by] = points.at(-1);
		const length = Math.hypot(bx - ax, by - ay);
		let most = 0;
		let index = 0;
		for (let i = 1; i < points.length - 1; i++) {
			const [x, y] = points[i];
			const distance =
				length < 1e-6
					? Math.hypot(x - ax, y - ay)
					: Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length;
			if (distance > most) {
				most = distance;
				index = i;
			}
		}
		if (most <= TOLERANCE) return [points[0], points.at(-1)];
		return [
			...visit(points.slice(0, index + 1)).slice(0, -1),
			...visit(points.slice(index)),
		];
	};
	return visit([...loop, loop[0]]).slice(0, -1);
}

function contains(loop, [x, y]) {
	let inside = false;
	for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
		const [ax, ay] = loop[i];
		const [bx, by] = loop[j];
		if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
			inside = !inside;
		}
	}
	return inside;
}

async function trace({ body, width, height }) {
	const scale = SIZE / Math.max(width, height);
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" color="#000" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
	return traceImage(Buffer.from(svg));
}

async function traceImage(source) {
	const { data, info } = await sharp(source)
		.flatten({ background: "#fff" })
		.greyscale()
		.extend({ top: 4, bottom: 4, left: 4, right: 4, background: "#fff" })
		.raw()
		.toBuffer({ resolveWithObject: true });
	const mask = new Uint8Array(info.width * info.height);
	for (let i = 0; i < mask.length; i++) {
		mask[i] = data[i * info.channels] < 128 ? 1 : 0;
	}
	const loops = borders(mask, info.width, info.height)
		.filter((loop) => Math.abs(area(loop)) > 90)
		.map((loop) => simplify(smooth(loop)))
		.filter((loop) => loop.length > 2);
	const outlines = loops.filter((loop) => area(loop) < 0);
	const holes = loops.filter((loop) => area(loop) > 0);

	const points = outlines.flat();
	const [left, right] = [Math.min, Math.max].map((f) =>
		f(...points.map((p) => p[0])),
	);
	const [top, bottom] = [Math.min, Math.max].map((f) =>
		f(...points.map((p) => p[1])),
	);
	const unit = SPAN / Math.max(right - left, bottom - top);
	const write = (loop) =>
		loop
			.map(([x, y]) =>
				[x - (left + right) / 2, (top + bottom) / 2 - y]
					.map((n) => String(Number((n * unit).toFixed(2))))
					.join(),
			)
			.join(" ");
	// A hole belongs to the smallest outline around it.
	const owner = (hole) =>
		outlines
			.filter((outline) => contains(outline, hole[0]))
			.sort((a, b) => Math.abs(area(a)) - Math.abs(area(b)))[0];
	return outlines.map((outline) =>
		[outline, ...holes.filter((hole) => owner(hole) === outline)]
			.map(write)
			.join("|"),
	);
}

/** Hangul as strokes: left, top, width and height. ㅇ in ㅎ is a ring. */
const HANGUL = {
	가: { strokes: ["0 2 38 9", "29 2 9 52", "54 -8 9 78", "63 26 16 9"] },
	한: {
		strokes: [
			"15 -9 17 8.5",
			"2 3.5 43 8.5",
			"54 -9 9 54",
			"63 12 15 9",
			"13 47 9 24",
			"13 62.5 54 8.5",
		],
		ring: "23.5 28.5 12.5 4.2",
	},
};

/** A character of Frex Sans GB (OFL), or strokes for a script it lacks. */
async function character(text) {
	if (HANGUL[text]) {
		const { strokes, ring } = HANGUL[text];
		const rects = strokes.map((stroke) => {
			const [x, y, width, height] = stroke.split(" ");
			return `<rect x="${x}" y="${y}" width="${width}" height="${height}"/>`;
		});
		const [x, y, outer, inner] = (ring ?? "0 0 0 0").split(" ").map(Number);
		const circle = ring
			? `<circle cx="${x}" cy="${y}" r="${(outer + inner) / 2}" fill="none" stroke="#000" stroke-width="${outer - inner}"/>`
			: "";
		return Buffer.from(
			`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 -9 80 80">${rects.join("")}${circle}</svg>`,
		);
	}
	// So many strokes run together when they are bold.
	const weight = text === "漢" ? "Regular" : "Bold";
	const image = sharp({
		text: {
			text,
			font: `Frex Sans GB ${weight}`,
			fontfile: `scripts/fonts/FrexSansGB-${weight}.woff2`,
			width: SIZE,
			height: SIZE,
		},
	});
	// The text comes as white on black.
	return image.negate({ alpha: false }).png().toBuffer();
}

// Only what the texts show: `<Skill name="…" />` and `<Toy sign="…">`, and the
// key of the Kick model (`kick.ts`).
const texts = ["cv", "cv.zh", "cv.ja"]
	.map((name) => readFileSync(`data/${name}.toml`, "utf8"))
	.join("\n");
const find = (pattern) => [
	...new Set([...texts.matchAll(pattern)].map((match) => match[1])),
];
const marks = {};
for (const name of [
	...find(/<Skill name="([^"]+)"/g),
	...find(/<Toy show="[^"]+" sign="([^"]+)"/g),
	"漢",
]) {
	marks[name] = await (icons[name]
		? trace(icons[name])
		: traceImage(await character(name)));
	const count = marks[name].join(" ").split(/[ |]/).length;
	console.log(`${name}: ${marks[name].length} parts, ${count} points`);
}
writeFileSync(output, `${JSON.stringify(marks, null, "\t")}\n`);
