import { CARDS, CODE_MODULE, type Shape } from "@/lib/name-card/layout";
import { followLight, type Light } from "@/lib/name-card/light";
import { QR_SIZE, qrModules } from "@/lib/site-qr";
import type { Locale } from "@/lib/types/cv";

export const INK = "#1a1a1a";
/** The distance between two dots, before it is rounded to whole pixels. */
const PITCH = 8 / 3;
const CODE = QR_SIZE * CODE_MODULE;
/** How thick two dots of the code are where they touch. */
const JOINT = 0.62;
const CODE_DOT = 0.52;

/** The ink of the portrait as running sums, so that any square is quick to read. */
interface Plate {
	size: number;
	ink: Float64Array;
	figure: Float64Array;
}

/** A dot of the screen: where it is, the ink of the figure, and the air around it. */
type Dot = [x: number, y: number, ink: number, air: number];

export const ease = (from: number, to: number, value: number) => {
	const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

export async function loadImage(src: string) {
	const image = new Image();
	image.src = src;
	await image.decode();
	return image;
}

let plate: Promise<Plate> | undefined;

/** `pnpm optimize-images` makes the file: red is the ink, green the figure. */
function loadPlate() {
	plate ??= loadImage("/images/avatar/avatar-ink.webp").then((image) => {
		const size = image.naturalWidth;
		const canvas = document.createElement("canvas");
		canvas.width = size;
		canvas.height = size;
		const context = canvas.getContext("2d", { willReadFrequently: true });
		if (!context) throw new Error("No canvas");
		context.drawImage(image, 0, 0);
		const { data } = context.getImageData(0, 0, size, size);
		const row = size + 1;
		const sums = (channel: number) => {
			const sum = new Float64Array(row * row);
			for (let y = 0; y < size; y++) {
				for (let x = 0; x < size; x++) {
					const at = (y + 1) * row + x + 1;
					sum[at] =
						data[(y * size + x) * 4 + channel] / 255 +
						sum[at - 1] +
						sum[at - row] -
						sum[at - row - 1];
				}
			}
			return sum;
		};
		return { size, ink: sums(0), figure: sums(1) };
	});
	plate.catch(() => {
		plate = undefined;
	});
	return plate;
}

/** Reads the average of a layer in a square around a point of the card. */
function reader(
	{ size }: Plate,
	layer: Float64Array,
	at: { x: number; y: number; size: number },
) {
	const scale = size / at.size;
	const row = size + 1;
	const inside = (value: number) =>
		Math.min(size, Math.max(0, Math.trunc(value)));
	return (x: number, y: number, side: number) => {
		const left = inside((x - at.x - side / 2) * scale);
		const right = inside((x - at.x + side / 2) * scale);
		const top = inside((y - at.y - side / 2) * scale);
		const bottom = inside((y - at.y + side / 2) * scale);
		if (right <= left || bottom <= top) return 0;
		const sum =
			layer[bottom * row + right] -
			layer[top * row + right] -
			layer[bottom * row + left] +
			layer[top * row + left];
		return sum / (side * scale) ** 2;
	};
}

/**
 * The portrait and the code as one screen of dots. `scale` says how many pixels a
 * unit of the card gets: between two dots there are always whole pixels, or the
 * eye sees a weave in the hair.
 */
export async function printFront(shape: Shape, locale: Locale, scale: number) {
	const source = await loadPlate();
	const pitch = Math.max(2, Math.round(PITCH * scale)) / scale;
	const { width, height, code, portrait, light: home } = CARDS[shape];
	const isWide = shape === "wide";
	const [fadeFrom, fadeTo] = portrait.fades;
	const ink = reader(source, source.ink, portrait);
	const figure = reader(source, source.figure, portrait);

	const dots: Dot[] = [];
	// A dot has its middle on a pixel, or between two when it is even.
	const start = pitch / 2;
	for (let y = start; y < height + pitch; y += pitch) {
		for (let x = start; x < width + pitch; x += pitch) {
			const beside = Math.hypot(
				Math.max(code.x - x, 0, x - code.x - CODE),
				Math.max(code.y - y, 0, y - code.y - CODE),
			);
			if (beside <= 0) continue;
			const glow = Math.min(1, figure(x, y, isWide ? 118 : 92) * 1.5) ** 2;
			const drawn = ink(x, y, pitch);
			if (drawn < 0.01 && glow < 0.02) continue;
			const tail = 1 - ease(fadeFrom, fadeTo, y);
			dots.push([
				x,
				y,
				drawn * tail * (isWide ? 1 : ease(4, 26, beside)),
				(1 - figure(x, y, pitch)) *
					glow *
					ease(2, 40, beside) *
					(isWide ? 1 - ease(fadeFrom + 20, fadeTo + 34, y) : 1),
			]);
		}
	}
	const drawCode = codeOf(locale, code);

	/** Dots are larger near the light. */
	return (context: CanvasRenderingContext2D, light: Light = home) => {
		context.fillStyle = INK;
		context.beginPath();
		for (const [x, y, drawn, air] of dots) {
			const near = Math.max(
				0,
				1 - Math.hypot(x - light.x, y - light.y) / home.reach,
			);
			const amount =
				drawn * (0.86 + 0.3 * near) + air * (0.07 + 0.32 * near ** 1.3);
			if (amount < 0.006) continue;
			const radius = pitch * Math.min(0.72, 0.565 * Math.sqrt(amount));
			context.moveTo(x + radius, y);
			context.arc(x, y, radius, 0, 7);
		}
		context.fill();
		drawCode(context);
	};
}

/** The code in dots that touch. Its corners stay square, or phones miss them. */
function codeOf(locale: Locale, at: { x: number; y: number }) {
	const modules = qrModules(locale);
	const last = QR_SIZE - 7;
	const isCorner = (x: number, y: number) =>
		(x < 7 && (y < 7 || y >= last)) || (x >= last && y < 7);
	const isDot = (x: number, y: number) =>
		Boolean(modules[y]?.[x]) && !isCorner(x, y);

	return (context: CanvasRenderingContext2D) => {
		context.save();
		context.translate(at.x, at.y);
		context.scale(CODE_MODULE, CODE_MODULE);
		context.beginPath();
		for (let y = 0; y < QR_SIZE; y++) {
			for (let x = 0; x < QR_SIZE; x++) {
				if (!isDot(x, y)) continue;
				const [middleX, middleY] = [x + 0.5, y + 0.5];
				const half = CODE_DOT * JOINT;
				context.moveTo(middleX + CODE_DOT, middleY);
				context.arc(middleX, middleY, CODE_DOT, 0, 7);
				if (isDot(x + 1, y)) context.rect(middleX, middleY - half, 1, 2 * half);
				if (isDot(x, y + 1)) context.rect(middleX - half, middleY, 2 * half, 1);
			}
		}
		context.fill();
		for (const [x, y] of [
			[0, 0],
			[last, 0],
			[0, last],
		]) {
			context.beginPath();
			context.roundRect(x, y, 7, 7, 1.1);
			context.roundRect(x + 1, y + 1, 5, 5, 0.5);
			context.fill("evenodd");
			context.beginPath();
			context.roundRect(x + 2, y + 2, 3, 3, 0.7);
			context.fill();
		}
		context.restore();
	};
}

/** Prints the front on `canvas`, which fills `face`, and lets the light follow. */
export function mountFront(
	face: HTMLElement,
	canvas: HTMLCanvasElement,
	shape: Shape,
	locale: Locale,
) {
	const { width, light: home } = CARDS[shape];
	const listeners = new AbortController();
	const { signal } = listeners;
	const context = canvas.getContext("2d");
	if (!context) return () => {};

	let print: Awaited<ReturnType<typeof printFront>> | undefined;
	const { ask } = followLight(
		face,
		width,
		home,
		(light) => {
			if (!print) return;
			const scale = canvas.width / width;
			context.setTransform(1, 0, 0, 1, 0, 0);
			context.clearRect(0, 0, canvas.width, canvas.height);
			context.setTransform(scale, 0, 0, scale, 0, 0);
			print(context, light);
			canvas.dataset.printed = "";
		},
		signal,
	);
	const sized = new ResizeObserver(() => {
		const density = Math.min(3, window.devicePixelRatio || 1);
		const across = Math.round(face.clientWidth * density);
		printFront(shape, locale, across / width).then(
			(next) => {
				if (signal.aborted) return;
				canvas.width = across;
				canvas.height = Math.round(face.clientHeight * density);
				print = next;
				ask();
			},
			// The words are there without the picture.
			() => {},
		);
	});
	sized.observe(face);
	signal.addEventListener("abort", () => sized.disconnect());
	return () => listeners.abort();
}
