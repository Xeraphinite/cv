"use client";

import * as Popover from "@radix-ui/react-popover";
import { useTranslations } from "next-intl";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { inkOn } from "@/lib/board/colors";
import type { Color } from "@/lib/board/post";
import { useIsDark } from "@/lib/use-is-dark";
import { Press } from "./press";

/** Hue in degrees, and how full and how bright the colour is, from 0 to 1. */
type Mix = [hue: number, full: number, bright: number];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function hexOf([hue, full, bright]: Mix) {
	const channel = (n: number) => {
		const k = (n + hue / 60) % 6;
		return bright - bright * full * Math.max(0, Math.min(k, 4 - k, 1));
	};
	return `#${[5, 3, 1]
		.map((n) =>
			Math.round(channel(n) * 255)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
}

function mixOf(hex: string): Mix {
	const [r, g, b] = [1, 3, 5].map(
		(i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255,
	);
	const most = Math.max(r, g, b);
	const range = most - Math.min(r, g, b);
	const hue = !range
		? 0
		: most === r
			? ((g - b) / range + 6) % 6
			: most === g
				? (b - r) / range + 2
				: (r - g) / range + 4;
	return [hue * 60, most ? range / most : 0, most];
}

/** The last place among the colours: one that the visitor mixes. */
export function ColorPicker({
	color,
	onColor,
}: {
	color: Color;
	onColor: (color: string) => void;
}) {
	const t = useTranslations("board.colors");
	const isDark = useIsDark();
	const isOwn = typeof color === "string";
	const [mix, setMix] = useState<Mix>(() =>
		isOwn ? mixOf(color) : [268, 0.55, 0.86],
	);
	const field = useRef<HTMLDivElement>(null);
	const hex = hexOf(mix);
	const [hue, full, bright] = mix;

	const change = (next: Mix) => {
		setMix(next);
		onColor(hexOf(next));
	};
	const point = (event: PointerEvent<HTMLDivElement>) => {
		const box = field.current?.getBoundingClientRect();
		if (!box) return;
		change([
			hue,
			clamp((event.clientX - box.left) / box.width),
			1 - clamp((event.clientY - box.top) / box.height),
		]);
	};
	const onKeys = (event: KeyboardEvent) => {
		const step = event.shiftKey ? 0.1 : 0.02;
		const [dx, dy] = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step],
		}[event.key] ?? [0, 0];
		if (!dx && !dy) return;
		event.preventDefault();
		change([hue, clamp(full + dx), clamp(bright + dy)]);
	};

	return (
		<Popover.Root>
			<Popover.Trigger asChild>
				<Press
					className="cv-board-color cv-board-color-own"
					style={isOwn ? { color: inkOn(color, isDark) } : undefined}
					aria-label={t("own")}
					aria-pressed={isOwn}
					data-sound="tick"
					onClick={() => onColor(hex)}
				/>
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Content
					className="cv-picker cv-locale-sans"
					aria-label={t("own")}
					side="top"
					align="end"
					sideOffset={10}
					collisionPadding={12}
				>
					<div
						ref={field}
						role="slider"
						tabIndex={0}
						className="cv-picker-field"
						style={{ backgroundColor: hexOf([hue, 1, 1]) }}
						aria-label={t("shade")}
						aria-valuemin={0}
						aria-valuemax={100}
						aria-valuenow={Math.round(bright * 100)}
						aria-valuetext={hex}
						onPointerDown={(event) => {
							event.currentTarget.setPointerCapture(event.pointerId);
							point(event);
						}}
						onPointerMove={(event) => event.buttons && point(event)}
						onKeyDown={onKeys}
					>
						<span
							style={{
								left: `${full * 100}%`,
								top: `${(1 - bright) * 100}%`,
								background: hex,
							}}
						/>
					</div>
					<input
						type="range"
						className="cv-picker-hue"
						aria-label={t("hue")}
						min={0}
						max={359}
						value={Math.round(hue)}
						style={{ color: hexOf([hue, 1, 1]) }}
						onChange={(event) =>
							// Grey has no hue to see, so it gets some colour.
							change([
								Number(event.target.value),
								full < 0.05 ? 0.6 : full,
								bright < 0.05 ? 0.8 : bright,
							])
						}
					/>
				</Popover.Content>
			</Popover.Portal>
		</Popover.Root>
	);
}
