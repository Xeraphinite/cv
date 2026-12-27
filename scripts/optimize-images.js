const path = require("node:path");
const sharp = require("sharp");

const root = path.join(__dirname, "..", "public");
const avatar = path.join(root, "images", "avatar");

// Pages serves these bytes unchanged. Leave enough pixels for 3x displays
// and preserve the original aspect ratio for the print's CSS crop.
async function optimizeImages() {
	await sharp(path.join(avatar, "avatar-illustrated.png"))
		.resize(1024)
		.webp({ quality: 94, effort: 6, smartSubsample: true })
		.toFile(path.join(avatar, "avatar-illustrated.webp"));
	await sharp(path.join(avatar, "portrait-original.jpg"))
		.autoOrient()
		.resize({ height: 960 })
		.webp({ quality: 94, effort: 6, smartSubsample: true })
		.toFile(path.join(avatar, "portrait-original.webp"));

	// The original square stays available for social previews.
	for (const [file, size] of [
		["favicon.png", 48],
		["apple-touch-icon.png", 180],
	]) {
		await sharp(path.join(root, "icon.png"))
			.resize(size)
			.png({ compressionLevel: 9 })
			.toFile(path.join(root, file));
	}
}

optimizeImages().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
