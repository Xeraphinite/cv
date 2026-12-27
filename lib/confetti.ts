/** A small drawing that flies with the paper: its shapes and where they are. */
export interface Sticker {
	shapes: readonly string[];
	color: string;
	x: number;
	y: number;
	size: number;
}

interface Piece {
	x: number;
	y: number;
	/** Pixels per second. */
	vx: number;
	vy: number;
	turn: number;
	spin: number;
	/** Paper flips over while it falls, and a drawing does not. */
	flip: number;
	life: number;
	color: string;
	size: number;
	sticker?: { path: Path2D; x: number; y: number; scale: number };
}

const DRAG = 2.6;
const GRAVITY = 620;
const FADE = 0.5;
const PAPERS = 54;

const between = (low: number, high: number) =>
	low + Math.random() * (high - low);

/**
 * A party popper goes off behind a print. The canvas lies under the print, so
 * what is written on it stays readable.
 */
export function popConfetti(print: DOMRect, stickers: readonly Sticker[]) {
	const canvas = document.createElement("canvas");
	const g = canvas.getContext("2d");
	if (!g || !stickers.length) return;

	const ratio = Math.min(2, window.devicePixelRatio || 1);
	const { innerWidth: width, innerHeight: height } = window;
	canvas.width = width * ratio;
	canvas.height = height * ratio;
	canvas.className = "cv-confetti";
	canvas.setAttribute("aria-hidden", "true");
	document.body.append(canvas);

	// The strength follows the print, so that a phone gets a smaller bang.
	const strength = print.width / 320;
	const drawings = stickers.map(({ shapes, ...rest }) => {
		const path = new Path2D();
		for (const shape of shapes) path.addPath(new Path2D(shape));
		return { path, ...rest };
	});
	const pieces: Piece[] = [];
	const shoot = (drawing?: (typeof drawings)[number]) => {
		// From -1 at the left edge of the print to 1 at the right one.
		const place = between(-1, 1);
		const angle = place * 1.15 + between(-0.2, 0.2);
		const speed = between(800, 1900) * strength;
		const size = drawing ? between(20, 32) : between(5, 9);
		pieces.push({
			x: print.left + print.width * (0.5 + place * 0.3),
			y: print.top + print.height * 0.3,
			vx: Math.sin(angle) * speed,
			vy: -Math.cos(angle) * speed,
			turn: between(-0.5, 0.5),
			spin: between(-4, 4),
			flip: drawing ? 0 : between(7, 13),
			life: between(2.1, 3),
			color: drawing?.color ?? stickers[pieces.length % stickers.length].color,
			size,
			sticker: drawing && {
				path: drawing.path,
				x: drawing.x,
				y: drawing.y,
				scale: size / drawing.size,
			},
		});
	};
	for (let i = 0; i < PAPERS; i++) shoot();
	for (const drawing of drawings) shoot(drawing);

	let last = performance.now();
	let age = 0;
	const draw = (now: number) => {
		// A page that was away for a while goes on where it stopped.
		const gap = Math.max(0, (now - last) / 1000);
		const step = gap > 1 ? 0 : gap;
		last = now;
		age += step;
		g.setTransform(ratio, 0, 0, ratio, 0, 0);
		g.clearRect(0, 0, width, height);
		let flying = false;
		const drag = Math.exp(-DRAG * step);
		for (const piece of pieces) {
			if (age > piece.life || piece.y > height + 40) continue;
			flying = true;
			piece.vx *= drag;
			piece.vy = piece.vy * drag + GRAVITY * step;
			piece.x += piece.vx * step;
			piece.y += piece.vy * step;
			piece.turn += piece.spin * drag * step;
			g.save();
			g.globalAlpha = Math.min(1, (piece.life - age) / FADE);
			g.fillStyle = piece.color;
			g.translate(piece.x, piece.y);
			g.rotate(piece.turn);
			if (piece.sticker) {
				const { path, x, y, scale } = piece.sticker;
				g.scale(scale, scale);
				g.translate(-x, -y);
				g.fill(path);
			} else {
				g.scale(1, Math.cos(age * piece.flip + piece.turn));
				g.fillRect(-piece.size / 2, -piece.size, piece.size, piece.size * 1.7);
			}
			g.restore();
		}
		if (flying) requestAnimationFrame(draw);
		else canvas.remove();
	};
	requestAnimationFrame(draw);
}
