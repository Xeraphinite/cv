import {
	type AnimationEvent,
	type CSSProperties,
	useId,
	useLayoutEffect,
	useState,
} from "react";
import { popConfetti, type Sticker } from "@/lib/confetti";
import recordings from "@/lib/handwriting.generated.json";
import { adaptiveInk } from "@/lib/ink";
import { playSoftly } from "@/lib/sound";

interface Stroke {
	/** The shape of the stroke. */
	d: string;
	/** The way of the pen, and how wide it is. */
	way: string;
	width: number;
	color: string;
	delay: number;
	length: number;
}

const writings: Partial<Record<string, Stroke[]>> = recordings.writings;

/** What it says, for screen readers. Change it together with the recording. */
const WORDS = "My best shot! It's me! 2026.5.";

/** The card opens before the pen starts, in ms. */
const LEAD = 260;

/**
 * How far the pen has come, in ms. The writing is long, so it waits while the
 * card is closed and goes on from there. It is kept until the page is reloaded.
 */
const written = new WeakMap<Stroke[], number>();

/** The coloured drawings on the print. Strokes that touch are one drawing. */
function drawings(strokes: Stroke[]) {
	const found: (Sticker & { shapes: string[]; box: number[] })[] = [];
	for (const { d, way, width, color } of strokes) {
		if (color === adaptiveInk.name) continue;
		const numbers = way.match(/-?[\d.]+/g)?.map(Number) ?? [];
		const xs = numbers.filter((_, i) => i % 2 === 0);
		const ys = numbers.filter((_, i) => i % 2 === 1);
		let box = [
			Math.min(...xs) - width,
			Math.min(...ys) - width,
			Math.max(...xs) + width,
			Math.max(...ys) + width,
		];
		const last = found.at(-1);
		const touches =
			last?.color === color &&
			box[0] < last.box[2] &&
			box[2] > last.box[0] &&
			box[1] < last.box[3] &&
			box[3] > last.box[1];
		const shapes = touches ? [...last.shapes, d] : [d];
		if (touches) {
			found.pop();
			box = box.map((edge, i) =>
				(i < 2 ? Math.min : Math.max)(edge, last.box[i]),
			);
		}
		const [left, top, right, bottom] = box;
		found.push({
			shapes,
			color,
			box,
			x: (left + right) / 2,
			y: (top + bottom) / 2,
			size: Math.max(right - left, bottom - top),
		});
	}
	return found;
}

/** Whoever watched to the end gets a small party with the owner's drawings. */
function celebrate(print: Element, strokes: Stroke[]) {
	popConfetti(print.getBoundingClientRect(), drawings(strokes));
	playSoftly("sparkle");
	print.animate(
		{ translate: ["0 0", "0 5px", "0 -3px", "0 0"] },
		{ duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
	);
}

/**
 * What the owner wrote on the instant photo, stroke by stroke as they wrote it.
 * Recorded with `pnpm handwriting`. It lies on the whole print, frame included.
 */
export function PhotoWriting({ locale = "en" }: { locale?: string }) {
	const id = useId();
	const strokes = writings[locale] ?? writings.all ?? [];
	const onLight = `${id}light`;
	const onPhoto = `${id}photo`;
	const [from] = useState(() =>
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
			? Number.POSITIVE_INFINITY
			: (written.get(strokes) ?? 0),
	);
	// The stroke under the pen. Only this one needs its mask, which is slow to
	// draw: those before it are complete, and those after it are not there yet.
	const [current, setCurrent] = useState(
		() =>
			strokes.filter(({ delay, length }) => delay + length <= from - LEAD)
				.length,
	);

	useLayoutEffect(() => {
		if (from === Number.POSITIVE_INFINITY) return;
		const start = performance.now();
		// Someone who leaves with the last stroke still gets the party later.
		const end = strokes.at(-1);
		const latest = end ? end.delay + end.length : 0;
		return () => {
			const now = Math.min(latest, from + performance.now() - start - LEAD);
			written.set(strokes, Math.max(from, written.get(strokes) ?? 0, now));
		};
	}, [from, strokes]);

	const begin = ({ target }: AnimationEvent<SVGSVGElement>) => {
		const stroke = Number((target as SVGElement).dataset.stroke);
		setCurrent((before) => Math.max(before, stroke));
	};
	const finish = ({ target, currentTarget }: AnimationEvent<SVGSVGElement>) => {
		if (Number((target as SVGElement).dataset.stroke) < strokes.length - 1)
			return;
		setCurrent(strokes.length);
		written.set(strokes, Number.POSITIVE_INFINITY);
		const print = currentTarget.closest(".cv-instant-print");
		if (print) celebrate(print, strokes);
	};

	return (
		<figcaption>
			<span className="sr-only" lang="en">
				{WORDS}
			</span>
			<svg
				className="cv-photo-writing"
				viewBox="0 0 1000 1096"
				aria-hidden="true"
				onAnimationStart={begin}
				onAnimationEnd={finish}
			>
				<clipPath id={onPhoto}>
					<path d={recordings.light.window} />
				</clipPath>
				<clipPath id={onLight}>
					<path d={recordings.light.paper} />
					<path d={recordings.light.photo} />
				</clipPath>
				{strokes.map((stroke, i) => (
					// The order of the strokes never changes.
					// biome-ignore lint/suspicious/noArrayIndexKey: see above.
					<g key={i}>
						{i >= current && (
							<mask
								id={`${id}${i}`}
								maskUnits="userSpaceOnUse"
								x="0"
								y="0"
								width="1000"
								height="1096"
							>
								<path
									d={stroke.way}
									pathLength={1}
									strokeWidth={stroke.width}
									data-stroke={i}
									style={
										{
											"--delay": `${LEAD - from + stroke.delay}ms`,
											"--length": `${stroke.length}ms`,
										} as CSSProperties
									}
								/>
							</mask>
						)}
						{i <= current && (
							<g mask={i === current ? `url(#${id}${i})` : undefined}>
								{stroke.color === adaptiveInk.name ? (
									<>
										<path
											d={stroke.d}
											fill={adaptiveInk.onDark}
											clipPath={`url(#${onPhoto})`}
										/>
										<path
											d={stroke.d}
											fill={adaptiveInk.onLight}
											clipPath={`url(#${onLight})`}
										/>
									</>
								) : (
									<path d={stroke.d} fill={stroke.color} />
								)}
							</g>
						)}
					</g>
				))}
			</svg>
		</figcaption>
	);
}
