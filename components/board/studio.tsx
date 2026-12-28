"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { type Color, isStamp, type Item } from "@/lib/board/post";
import { knock } from "@/lib/touch";
import { Press } from "./press";
import { Sheet, type Tool } from "./sheet";
import { StickerPreview } from "./sticker";
import { Colors, Pens, recolored, Stamps } from "./tools";
import type { DraftState } from "./use-draft";

/** The sheet over the whole window, with everything on the table. */
export default function Studio({
	open,
	onOpenChange,
	state,
	pen,
	onPen,
	color,
	onColor,
	onFull,
	message,
	children,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	state: DraftState;
	pen: number;
	onPen: (pen: number) => void;
	color: Color;
	onColor: (color: Color) => void;
	onFull: () => void;
	message?: string;
	/** The name and the button that sends. */
	children: ReactNode;
}) {
	const t = useTranslations("board");
	const { draft, canUndo, canRedo, dispatch } = state;
	const { items } = draft;
	const [tool, setTool] = useState<Tool>("pen");
	const [selected, setSelected] = useState<number>();
	const opener = useRef<Element | null>(null);
	const draw = (next: Item[]) => dispatch({ type: "draw", items: next });
	const travel = (type: "undo" | "redo") => {
		setSelected(undefined);
		dispatch({ type });
		knock();
	};

	useEffect(() => {
		if (!open) return;
		const onKey = (event: KeyboardEvent) => {
			if (!(event.ctrlKey || event.metaKey)) return;
			// In a text field the keys belong to the text.
			if (event.target instanceof HTMLInputElement) return;
			const key = event.key.toLowerCase();
			if (key !== "z" && key !== "y") return;
			event.preventDefault();
			setSelected(undefined);
			dispatch({ type: key === "y" || event.shiftKey ? "redo" : "undo" });
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open, dispatch]);

	const picked = selected === undefined ? undefined : items[selected];

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Content
					className="cv-studio cv-locale-sans"
					aria-describedby={undefined}
					// The first button would show its ring at once, so the page itself is entered.
					onOpenAutoFocus={(event) => {
						event.preventDefault();
						opener.current = document.activeElement;
						(event.currentTarget as HTMLElement).focus({ preventScroll: true });
					}}
					onCloseAutoFocus={(event) => {
						event.preventDefault();
						if (opener.current instanceof HTMLElement)
							opener.current.focus({ preventScroll: true });
					}}
				>
					<Dialog.Title className="sr-only">{t("sticker")}</Dialog.Title>
					<div className="cv-studio-top">
						<Dialog.Close className="cv-board-tool" aria-label={t("close")}>
							<Icon icon="mingcute:down-line" />
						</Dialog.Close>
						<div>
							<Press
								className="cv-board-tool"
								aria-label={t("undo")}
								disabled={!canUndo}
								onClick={() => travel("undo")}
							>
								<Icon icon="mingcute:back-2-line" />
							</Press>
							<Press
								className="cv-board-tool"
								aria-label={t("redo")}
								disabled={!canRedo}
								onClick={() => travel("redo")}
							>
								<Icon icon="mingcute:forward-2-line" />
							</Press>
							<Press
								className="cv-board-tool"
								aria-label={t("clear")}
								disabled={!items.length}
								onClick={() => {
									setSelected(undefined);
									draw([]);
									knock([6, 30, 6]);
								}}
							>
								<Icon icon="mingcute:delete-2-line" />
							</Press>
						</div>
					</div>
					<Sheet
						items={items}
						onItems={draw}
						onFull={onFull}
						tool={tool}
						pen={pen}
						color={color}
						selected={selected}
						onSelect={setSelected}
						label={t("sheet")}
					>
						{t("drawHere")}
					</Sheet>
					<div className="cv-studio-tools">
						<StickerPreview items={items} />
						<Colors
							color={picked?.color ?? color}
							onColor={(next) => {
								onColor(next);
								knock();
								const other = recolored(items, selected, next);
								if (other)
									dispatch({
										type: "draw",
										items: other,
										step: `color ${selected}`,
									});
							}}
						/>
						<div className="cv-studio-kinds">
							<Pens
								pen={pen}
								tool={tool}
								onPen={onPen}
								onTool={(next) => {
									setSelected(undefined);
									setTool(next);
									knock();
								}}
							/>
							{/* Takes a ready-made sticker in the hand again. */}
							{items.some(isStamp) ? (
								<Press
									className="cv-board-tool cv-board-tool-wide"
									aria-pressed={tool === "stamps"}
									data-sound="tick"
									onClick={() => {
										setTool("stamps");
										setSelected(items.findLastIndex(isStamp));
										knock();
									}}
								>
									<Icon icon="mingcute:move-line" />
									{t("pickUp")}
								</Press>
							) : null}
						</div>
						<Stamps
							color={color}
							onStamp={(stamp) => {
								draw([...items, stamp]);
								setSelected(items.length);
								knock(12);
							}}
						/>
						<p className="cv-board-message" role="status">
							{message}
						</p>
						{children}
					</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
