"use client";

import { useEffect, useRef, useState } from "react";

/** One dot per CSS pixel. Narrower frames cut the sides and the bottom. */
export const SIZE = 320;

/**
 * A portrait printed in coloured ink dots, as large as the dots of the models.
 * `pnpm optimize-images` prints the file for whole pixel ratios. At any other
 * zoom the browser would make some dots wider than others, so it is printed
 * again here with whole screen pixels for each dot.
 */
export function DotPortrait({
	src,
	alt,
	width = SIZE,
}: {
	src: string;
	alt: string;
	/** In CSS pixels. Another width gets fewer dots, not smaller ones. */
	width?: number;
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const [isPrinted, setIsPrinted] = useState(false);

	useEffect(() => {
		const surface = canvas.current;
		if (!surface) return;
		let disposed = false;
		let source: HTMLImageElement | undefined;
		let printed = 0;

		const print = async () => {
			const density = window.devicePixelRatio || 1;
			const dot = Math.max(1, Math.floor(density + 0.4));
			const size = Math.round((width * density) / dot);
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
				const context = surface.getContext("2d", { willReadFrequently: true });
				if (disposed || !context) return;
				surface.width = size;
				surface.height = size;
				context.imageSmoothingQuality = "high";
				context.drawImage(source, 0, 0, size, size);
				const image = context.getImageData(0, 0, size, size);
				printDots(image.data, size);
				context.putImageData(image, 0, 0);
				printed = size;
			}
			setIsPrinted(true);
		};
		// The file is a fair print at any zoom, so a failure changes nothing.
		const update = () => void print().catch(() => {});
		update();
		window.addEventListener("resize", update);
		return () => {
			disposed = true;
			window.removeEventListener("resize", update);
		};
	}, [src, width]);

	return (
		<span
			className="cv-dot-portrait"
			data-printed={isPrinted || undefined}
			style={{ "--portrait-size": `${width}px` } as React.CSSProperties}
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
