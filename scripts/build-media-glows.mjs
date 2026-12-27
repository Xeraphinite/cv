import { readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

// The blurred background of the media cards. It is too small to be a request of
// its own, and a blur in the browser would drop frames while it moves. White
// text stands on it, so it is dark.
const folder = "public/images/media";
const glows = {};
for (const file of readdirSync(folder).sort()) {
	const { data } = await sharp(`${folder}/${file}`)
		.resize(48, 48, { fit: "cover" })
		.blur(5)
		.modulate({ brightness: 0.5, saturation: 1.6 })
		.webp({ quality: 70 })
		.toBuffer({ resolveWithObject: true });
	glows[file.replace(".webp", "")] =
		`data:image/webp;base64,${data.toString("base64")}`;
}
writeFileSync(
	"lib/media-glows.generated.json",
	`${JSON.stringify(glows, null, "\t")}\n`,
);
console.log(`Wrote ${Object.keys(glows).length} glows.`);
