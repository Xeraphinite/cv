const path = require("node:path");
const sharp = require("sharp");
const { printDots } = require("../lib/dot-print.ts");

const root = path.join(__dirname, "..", "public");
const avatar = path.join(root, "images", "avatar");

/**
 * The portrait as ink for the name card: red is how dark a point is, green
 * whether it belongs to the figure. The white around the figure is found from
 * the edges. The blue of the shirt and the yellow of the flower turn into greys
 * that stay apart. See lib/name-card/front.ts.
 */
async function printPlate(source, target, size) {
	const colors = await sharp(source)
		.resize(size)
		.ensureAlpha()
		.raw()
		.toBuffer();
	const isWhite = (at) =>
		colors[at * 4 + 3] < 128 ||
		Math.min(...colors.subarray(at * 4, at * 4 + 3)) > 238;
	const isAround = new Uint8Array(size * size);
	const next = [];
	for (let at = 0; at < size; at++) next.push(at);
	for (let y = 0; y < size * 0.7; y++) next.push(y * size, (y + 1) * size - 1);
	while (next.length) {
		const at = next.pop();
		if (isAround[at] || !isWhite(at)) continue;
		isAround[at] = 1;
		const x = at % size;
		if (x) next.push(at - 1);
		if (x < size - 1) next.push(at + 1);
		if (at >= size) next.push(at - size);
		if (at < size * (size - 1)) next.push(at + size);
	}
	const inkOf = (red, green, blue) => {
		const light = (0.3 * red + 0.59 * green + 0.11 * blue) / 255;
		if (blue > red + 36 && blue > green + 30) {
			return 1 - Math.min(1, Math.max(0, (blue - 70) / 70)) * 0.64;
		}
		if (red > green + 30 && green > blue + 60) {
			return 0.2 + Math.max(0, 0.62 - light) * 1.6;
		}
		return light > 0.72 ? (1 - light) * 0.22 : (0.95 - light) * 1.25;
	};
	const plate = Buffer.alloc(size * size * 3);
	for (let at = 0; at < size * size; at++) {
		if (isAround[at]) continue;
		const ink = inkOf(...colors.subarray(at * 4, at * 4 + 3));
		plate[at * 3] = Math.round(Math.min(1, ink) * 255);
		plate[at * 3 + 1] = 255;
	}
	await sharp(plate, { raw: { width: size, height: size, channels: 3 } })
		.webp({ lossless: true, effort: 6 })
		.toFile(target);
}

// Pages serves these bytes unchanged. Leave enough pixels for 3x displays
// and preserve the original aspect ratio for the print's CSS crop.
async function optimizeImages() {
	await sharp(path.join(avatar, "avatar-illustrated.png"))
		.resize(1024)
		.webp({ quality: 94, effort: 6, smartSubsample: true })
		.toFile(path.join(avatar, "avatar-illustrated.webp"));
	// The same picture in ink dots, one for each CSS pixel. See dot-portrait.tsx.
	const dots = await sharp(path.join(avatar, "avatar-illustrated.png"))
		.resize(320)
		.ensureAlpha()
		.raw()
		.toBuffer();
	printDots(dots, 320);
	await sharp(dots, { raw: { width: 320, height: 320, channels: 4 } })
		.png({ compressionLevel: 9, effort: 10 })
		.toFile(path.join(avatar, "avatar-illustrated-dots.png"));

	await printPlate(
		path.join(avatar, "avatar-illustrated.png"),
		path.join(avatar, "avatar-ink.webp"),
		480,
	);

	// Browsers that take no SVG icon, home screens and social previews. The last
	// two crop or fill the square, so the keycap gets white paper around it.
	for (const [file, size, share] of [
		["favicon.png", 48, 1],
		["apple-touch-icon.png", 180, 0.72],
		["icon.png", 1024, 0.56],
	]) {
		const drawn = Math.round(size * share);
		const before = Math.floor((size - drawn) / 2);
		const after = size - drawn - before;
		const icon = sharp(path.join(root, "icon.svg"), {
			density: (72 * drawn) / 64,
		}).resize(drawn);
		if (share < 1)
			icon
				.extend({
					top: before,
					bottom: after,
					left: before,
					right: after,
					background: "#fff",
				})
				.flatten({ background: "#fff" });
		await icon.png({ compressionLevel: 9 }).toFile(path.join(root, file));
	}
}

optimizeImages().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
