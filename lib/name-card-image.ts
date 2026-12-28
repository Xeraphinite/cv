import { CARD, type NameCard, nameGlyphs, PORTRAIT, QR } from "@/lib/name-card";
import { qrPath } from "@/lib/site-qr";
import type { Locale } from "@/lib/types/cv";

const PAPER = "#fff";
const INK = "#1a1a1a";
/** Every dot of the portrait becomes three pixels. */
const SCALE = 3;

function load(src: string) {
	const image = new Image();
	image.src = src;
	return image.decode().then(() => image);
}

/** The faces of the page, which have made-up names, for the canvas. */
function facesOf(root: HTMLElement) {
	const probe = document.createElement("span");
	root.append(probe);
	const read = (className: string) => {
		probe.className = className;
		return getComputedStyle(probe).fontFamily;
	};
	const faces = {
		serif: read("cv-locale-serif"),
		sans: read("cv-locale-sans"),
	};
	probe.remove();
	return faces;
}

/** The still version of the name card, as a PNG of 1080 by 1788. */
export async function drawNameCard(
	card: NameCard,
	{ avatar, locale }: { avatar: string; locale: Locale },
) {
	const faces = facesOf(document.body);
	const fontOf = (line: NameCard["lines"][number]) =>
		`${line.weight} ${line.size}px ${faces[line.face]}`;
	const [portrait, latin] = await Promise.all([
		load(avatar.replace(/\.\w+$/, "-dots.png")),
		load("/images/laura-english-title.svg"),
		...card.lines.map((line) => document.fonts.load(fontOf(line), line.text)),
	]);

	const canvas = document.createElement("canvas");
	canvas.width = CARD.width * SCALE;
	canvas.height = CARD.height * SCALE;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("No canvas");
	context.scale(SCALE, SCALE);
	context.fillStyle = PAPER;
	context.fillRect(0, 0, CARD.width, CARD.height);

	context.imageSmoothingEnabled = false;
	context.drawImage(
		portrait,
		PORTRAIT.x,
		PORTRAIT.y,
		PORTRAIT.size,
		PORTRAIT.size,
	);
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = "high";

	context.fillStyle = INK;
	const { glyphs, width } = nameGlyphs(card.name);
	const scale = card.name.width / width;
	for (const glyph of glyphs) {
		context.save();
		context.translate(
			card.name.x + glyph.x * scale,
			card.name.y + glyph.y * scale,
		);
		context.scale(glyph.scale * scale, -glyph.scale * scale);
		context.fill(new Path2D(glyph.path));
		context.restore();
	}
	context.save();
	context.globalAlpha = 0.72;
	context.drawImage(
		latin,
		card.latin.x,
		card.latin.y,
		card.latin.width,
		card.latin.height,
	);
	context.restore();

	for (const line of card.lines) {
		context.globalAlpha = line.tone;
		context.font = fontOf(line);
		context.fillText(line.text, line.x, line.y);
	}
	context.globalAlpha = 1;

	context.save();
	context.translate(QR.x, QR.y);
	context.scale(QR.module, QR.module);
	context.fill(new Path2D(qrPath(locale)));
	context.restore();

	return new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
			"image/png",
		),
	);
}
