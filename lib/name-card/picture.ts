import { createBoard } from "@/lib/name-card/board";
import { INK, loadImage, printFront } from "@/lib/name-card/front";
import { CARDS, type NameCard, nameGlyphs } from "@/lib/name-card/layout";
import type { Locale } from "@/lib/types/cv";

export type Side = "front" | "back";

const PAPER = "#fdfdfc";
/** Pixels for each unit of the card, and for each dot of its back. */
const SCALE = 3;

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

async function drawFront(
	context: CanvasRenderingContext2D,
	card: NameCard,
	locale: Locale,
) {
	const faces = facesOf(document.body);
	const fontOf = (line: NameCard["lines"][number]) =>
		`${line.weight} ${line.size}px ${faces[line.face]}`;
	const [print, latin] = await Promise.all([
		printFront(card.shape, locale, SCALE),
		loadImage("/images/laura-english-title.svg"),
		...card.lines.map((line) => document.fonts.load(fontOf(line), line.text)),
	]);

	const { width, height } = CARDS[card.shape];
	context.fillStyle = PAPER;
	context.fillRect(0, 0, width, height);
	print(context);

	context.fillStyle = INK;
	const { glyphs, width: drawnWidth } = nameGlyphs(card.name);
	const scale = card.name.width / drawnWidth;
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
}

async function drawBack(
	context: CanvasRenderingContext2D,
	card: NameCard,
	locale: Locale,
) {
	const { width, height, boardLight } = CARDS[card.shape];
	const board = createBoard(card.shape, locale, width);
	// The page may answer between two models.
	while (board.drawNext(true)) {
		await new Promise((resolve) => window.setTimeout(resolve));
	}
	const image = new ImageData(width, height);
	board.print(new Uint32Array(image.data.buffer), boardLight);
	const small = document.createElement("canvas");
	small.width = width;
	small.height = height;
	small.getContext("2d")?.putImageData(image, 0, 0);
	context.fillStyle = INK;
	context.fillRect(0, 0, width, height);
	context.imageSmoothingEnabled = false;
	context.drawImage(small, 0, 0, width, height);
}

/** The still version of one side of the card, as a PNG with 596 × 3 pixels along it. */
export async function drawNameCard(card: NameCard, side: Side, locale: Locale) {
	const { width, height } = CARDS[card.shape];
	const canvas = document.createElement("canvas");
	canvas.width = width * SCALE;
	canvas.height = height * SCALE;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("No canvas");
	context.scale(SCALE, SCALE);
	await (side === "front" ? drawFront : drawBack)(context, card, locale);

	return new Promise<Blob>((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
			"image/png",
		),
	);
}
