"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Icon } from "@/components/ui/icon";
import { inkOn } from "@/lib/board/colors";
import { boundsOf, strokesOf } from "@/lib/board/draw";
import {
	COLORS,
	type Color,
	isStamp,
	type Item,
	PENS,
	SHEET,
	type Stamp,
} from "@/lib/board/post";
import { stampNames } from "@/lib/board/stamps";
import { inkShape } from "@/lib/ink";
import { useIsDark } from "@/lib/use-is-dark";
import { ColorPicker } from "./picker";
import { Press } from "./press";
import type { Tool } from "./sheet";

const colorNames = [
	"ink",
	"red",
	"orange",
	"yellow",
	"green",
	"cyan",
	"blue",
	"purple",
	"pink",
] as const;
const penNames = ["thin", "medium", "thick"] as const;

/** The items after the sticker in hand has got another colour. */
export const recolored = (
	items: Item[],
	index: number | undefined,
	color: Color,
) => {
	const item = index === undefined ? undefined : items[index];
	return item && isStamp(item)
		? items.map((other, i) => (i === index ? { ...item, color } : other))
		: undefined;
};

export function Colors({
	color,
	onColor,
}: {
	color: Color;
	onColor: (color: Color) => void;
}) {
	const t = useTranslations("board.colors");
	const isDark = useIsDark();
	return (
		<div className="cv-board-colors">
			{COLORS.map((value, i) => (
				<Press
					key={value}
					className="cv-board-color"
					style={{ color: inkOn(i, isDark) }}
					aria-label={t(colorNames[i])}
					aria-pressed={i === color}
					data-sound="tick"
					onClick={() => onColor(i)}
				/>
			))}
			<ColorPicker color={color} onColor={onColor} />
		</div>
	);
}

export function Pens({
	pen,
	tool,
	onPen,
	onTool,
}: {
	pen: number;
	tool: Tool;
	onPen: (pen: number) => void;
	onTool: (tool: Tool) => void;
}) {
	const t = useTranslations("board");
	return (
		<div className="cv-board-pens">
			{PENS.map((width, i) => (
				<Press
					key={width}
					className="cv-board-tool"
					aria-label={t(`pens.${penNames[i]}`)}
					aria-pressed={tool === "pen" && i === pen}
					data-sound="tick"
					onClick={() => {
						onPen(i);
						onTool("pen");
					}}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path
							d="M4 15.5C6.5 8.5 9 7 10.5 9.5S11 16 13.5 16 17 11 20 8.5"
							fill="none"
							stroke="currentColor"
							strokeLinecap="round"
							strokeWidth={[1.6, 3, 5][i]}
						/>
					</svg>
				</Press>
			))}
			<Press
				className="cv-board-tool"
				aria-label={t("eraser")}
				aria-pressed={tool === "eraser"}
				data-sound="tick"
				onClick={() => onTool("eraser")}
			>
				<Icon icon="mingcute:eraser-line" />
			</Press>
		</div>
	);
}

/** Each is one character for the check in `lib/board/post.ts`. */
const EMOJI = [..."👋😊😂🥹😭😍🤔😮😎🥳😴🫠🙏👍👏🫶💖✨🎉🔥🌸🍀🍵🎧"];

/** A row of pictures for the text of a note. */
export function Emoji({ onEmoji }: { onEmoji: (emoji: string) => void }) {
	const t = useTranslations("board");
	return (
		<div className="cv-board-emoji" role="group" aria-label={t("emoji")}>
			{EMOJI.map((emoji) => (
				<Press
					key={emoji}
					className="cv-board-tool"
					data-sound="tick"
					// The field keeps the cursor, and a phone keeps its keyboard.
					onPointerDown={(event) => event.preventDefault()}
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => onEmoji(emoji)}
				>
					{emoji}
				</Press>
			))}
		</div>
	);
}

/** One of the ready-made stickers as a small picture. */
function StampPicture({ name }: { name: string }) {
	const { box, shape } = useMemo(() => {
		const strokes = strokesOf({
			stamp: name,
			color: 0,
			x: SHEET / 2,
			y: SHEET / 2,
			size: SHEET,
			turn: 0,
		});
		const { left, top, width, height } = boundsOf(strokes);
		return {
			box: `${left} ${top} ${width} ${height}`,
			shape: strokes.map(({ line }) => inkShape(line)).join(""),
		};
	}, [name]);
	return (
		<svg viewBox={box} aria-hidden="true">
			<path d={shape} fill="currentColor" />
		</svg>
	);
}

/** The box of stickers. A new one lands near the middle of the sheet. */
export function Stamps({
	color,
	onStamp,
}: {
	color: Color;
	onStamp: (stamp: Stamp) => void;
}) {
	const t = useTranslations("board.stamps");
	const isDark = useIsDark();
	const near = () => SHEET / 2 + Math.round((Math.random() - 0.5) * 260);
	return (
		<div className="cv-board-stamps" style={{ color: inkOn(color, isDark) }}>
			{stampNames.map((name) => (
				<Press
					key={name}
					className="cv-board-stamp"
					aria-label={t(name)}
					data-sound="droplet"
					onClick={() =>
						onStamp({
							stamp: name,
							color,
							x: near(),
							y: near(),
							size: 360,
							turn: Math.round((Math.random() - 0.5) * 20),
						})
					}
				>
					<StampPicture name={name} />
				</Press>
			))}
		</div>
	);
}
