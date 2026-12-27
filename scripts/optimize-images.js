const path = require("node:path");
const sharp = require("sharp");
const { printDots } = require("../lib/dot-print.ts");

const root = path.join(__dirname, "..", "public");
const avatar = path.join(root, "images", "avatar");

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
	await sharp(path.join(avatar, "portrait-original.jpg"))
		.autoOrient()
		.resize({ height: 960 })
		.webp({ quality: 94, effort: 6, smartSubsample: true })
		.toFile(path.join(avatar, "portrait-original.webp"));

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
