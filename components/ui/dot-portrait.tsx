"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** One dot per CSS pixel. Narrower frames cut the sides and the bottom. */
export const SIZE = 320;

/** The last print, so that coming back to the page does not print it again. */
let kept: { src: string; image: ImageData } | undefined;

/**
 * A portrait printed in coloured ink dots, as large as the dots of the models.
 * `pnpm optimize-images` prints the file for whole pixel ratios. At any other
 * zoom the browser would make some dots wider than others, so it is printed
 * again here with whole screen pixels for each dot.
 */
export function DotPortrait({ src, alt }: { src: string; alt: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [isPrinted, setIsPrinted] = useState(false);

	useLayoutEffect(() => {
		const surface = canvas.current;
		if (!surface) return;
		let disposed = false;
		let source: HTMLImageElement | undefined;
		let printed = 0;
		const show = (image: ImageData) => {
			surface.width = image.width;
			surface.height = image.height;
			surface.getContext("2d")?.putImageData(image, 0, 0);
			printed = image.width;
			setIsPrinted(true);
		};

		const print = async () => {
			const density = window.devicePixelRatio || 1;
			const dot = Math.max(1, Math.floor(density + 0.4));
			const size = Math.round((SIZE * density) / dot);
			if (kept?.src === src && kept.image.width === size) {
				show(kept.image);
				return;
			}
			if (size === SIZE) {
				setIsPrinted(false);
				return;
			}
			if (size !== printed) {
				if (!source) {
					source = new Image();
					source.src = src;
				}
				const [{ printDots }] = await Promise.all([
					import("@/lib/dot-print"),
					source.decode(),
				]);
				const context = new OffscreenCanvas(size, size).getContext("2d", {
					willReadFrequently: true,
				});
				if (disposed || !context) return;
				context.imageSmoothingQuality = "high";
				context.drawImage(source, 0, 0, size, size);
				const image = context.getImageData(0, 0, size, size);
				printDots(image.data, size);
				kept = { src, image };
				show(image);
			}
		};
		// The file is a fair print at any zoom, so a failure changes nothing.
		const update = () => void print().catch(() => {});
		update();
		window.addEventListener("resize", update);
		return () => {
			disposed = true;
			window.removeEventListener("resize", update);
		};
	}, [src]);

	return (
		<span
			className="cv-dot-portrait"
			data-printed={isPrinted || undefined}
			style={{ "--portrait-size": `${SIZE}px` } as React.CSSProperties}
		>
			{/* biome-ignore lint/performance/noImgElement: its dots must not be resampled. */}
			<img
				src={src.replace(/\.\w+$/, "-dots.png")}
				alt={alt}
				width={SIZE}
				height={SIZE}
				fetchPriority="high"
			/>
			<canvas ref={canvas} aria-hidden="true" />
		</span>
	);
}
