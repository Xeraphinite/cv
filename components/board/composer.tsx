"use client";

import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { type FormEvent, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/ui/icon";
import {
	type Color,
	type Draft,
	type Item,
	type Kind,
	MAX_NAME,
	MAX_TEXT,
	readDraft,
} from "@/lib/board/post";
import { playSoftly } from "@/lib/sound";
import { knock } from "@/lib/touch";
import { sizeOf, StickyPaper } from "./piece";
import { Press } from "./press";
import { Sheet } from "./sheet";
import { Colors, Emoji, recolored, Stamps } from "./tools";
import type { DraftState } from "./use-draft";

const loadStudio = () => import("./studio");
const Studio = dynamic(loadStudio, { ssr: false });

type Trouble = "tooMany" | "failed" | "sheetFull";

/** Sends a draft, or says what went wrong. */
async function send(draft: Draft, website: string) {
	try {
		const response = await fetch("/api/board", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				kind: draft.kind,
				name: draft.name,
				website,
				...(draft.kind === "note"
					? { text: draft.text }
					: { items: draft.items }),
			}),
		});
		if (response.ok) return undefined;
		return response.status === 429 ? "tooMany" : "failed";
	} catch {
		return "failed";
	}
}

/** The large sheet is gone by then, so that the piece is seen on the wall. */
const CLOSING_MS = 200;

/**
 * The empty piece on the wall. A visitor types a note on it, or draws a sticker,
 * here or on a sheet as large as the window. The paper is as large as what hangs
 * on the wall, with the name on it, and the tools are beside it or below. So the
 * piece can stay in its place, and the tools go (see `OwnPiece`).
 */
export function Composer({
	state,
	isTrial,
	onPost,
}: {
	state: DraftState;
	/** Shows how it works and sends nothing. */
	isTrial: boolean;
	onPost: (draft: Draft) => void;
}) {
	const t = useTranslations("board");
	const locale = useLocale();
	const hint = useId();
	const { draft, canUndo, dispatch } = state;
	const [pen, setPen] = useState(1);
	const [color, setColor] = useState<Color>(0);
	/** The ready-made sticker that has just come onto the sheet. */
	const [selected, setSelected] = useState<number>();
	const [isOpen, setIsOpen] = useState(false);
	const [wasOpen, setWasOpen] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [trouble, setTrouble] = useState<Trouble>();
	const [website, setWebsite] = useState("");
	const field = useRef<HTMLTextAreaElement>(null);
	const isNote = draft.kind === "note";
	const ready = readDraft(draft);

	const write = (change: Partial<Draft>) => {
		setTrouble(undefined);
		dispatch({ type: "write", change });
	};
	/** Puts an emoji where the cursor is, or was. */
	const insert = (emoji: string) => {
		const target = field.current;
		if (!target || [...draft.text].length >= MAX_TEXT) return;
		const at = target.selectionStart + emoji.length;
		const text =
			draft.text.slice(0, target.selectionStart) +
			emoji +
			draft.text.slice(target.selectionEnd);
		flushSync(() => write({ text }));
		target.setSelectionRange(at, at);
		knock();
	};
	const draw = (items: Item[]) => {
		setTrouble(undefined);
		dispatch({ type: "draw", items });
	};
	const onFull = () => {
		setTrouble("sheetFull");
		knock([20, 40, 20]);
	};

	const submit = async (event: FormEvent) => {
		event.preventDefault();
		if (!ready || isSending) return;
		setIsSending(true);
		setTrouble(undefined);
		const problem = isTrial ? undefined : await send(ready, website);
		setIsSending(false);
		if (problem) {
			setTrouble(problem);
			playSoftly("error");
			return;
		}
		if (isOpen) {
			setIsOpen(false);
			await new Promise((resolve) => setTimeout(resolve, CLOSING_MS));
		}
		onPost(ready);
		playSoftly("success");
		knock([8, 50, 14]);
	};

	const message = trouble ? t(trouble) : undefined;
	const nameField = (
		<input
			className="cv-board-name"
			aria-label={t("name")}
			placeholder={t("name")}
			autoComplete="off"
			maxLength={MAX_NAME}
			value={draft.name}
			onChange={(event) => write({ name: event.target.value })}
		/>
	);
	const postButton = (
		<button
			type="submit"
			className="cv-board-post"
			disabled={!ready || isSending}
			data-sound="press"
		>
			{t(isSending ? "posting" : "post")}
		</button>
	);

	return (
		<form className="cv-composer cv-locale-sans" onSubmit={submit}>
			<div className="cv-composer-paper">
				{isNote ? (
					<div className="cv-slip cv-sticky" data-size={sizeOf(draft.text)}>
						<StickyPaper />
						{/* The same text lies unseen below and makes the field as high as it. */}
						<div className="cv-own-text" data-text={draft.text}>
							<textarea
								ref={field}
								lang={locale}
								aria-label={t("note")}
								aria-describedby={hint}
								placeholder={t("writeHere")}
								maxLength={MAX_TEXT}
								value={draft.text}
								onChange={(event) => write({ text: event.target.value })}
							/>
						</div>
						<div className="cv-own-sign">{nameField}</div>
					</div>
				) : (
					<div className="cv-own-sticker">
						<Sheet
							items={draft.items}
							onItems={draw}
							onFull={onFull}
							tool="pen"
							pen={pen}
							color={color}
							selected={selected}
							onSelect={setSelected}
							label={t("sheet")}
						>
							{t("drawHere")}
						</Sheet>
						<div className="cv-own-sign">{nameField}</div>
					</div>
				)}
			</div>
			<div className="cv-composer-tools">
				<div className="cv-composer-kinds">
					{(["note", "sticker"] satisfies Kind[]).map((kind) => (
						<Press
							key={kind}
							className="cv-board-tool cv-board-tool-wide"
							aria-pressed={draft.kind === kind}
							data-sound="tick"
							onClick={() => {
								write({ kind });
								knock();
							}}
						>
							<Icon
								icon={
									kind === "note"
										? "mingcute:edit-3-line"
										: "mingcute:pencil-line"
								}
							/>
							{t(kind)}
						</Press>
					))}
				</div>
				{isNote ? (
					<Emoji onEmoji={insert} />
				) : (
					<>
						<Colors
							color={color}
							onColor={(next) => {
								setColor(next);
								knock();
								const other = recolored(draft.items, selected, next);
								if (other)
									dispatch({
										type: "draw",
										items: other,
										step: `color ${selected}`,
									});
							}}
						/>
						<Stamps
							color={color}
							onStamp={(stamp) => {
								draw([...draft.items, stamp]);
								setSelected(draft.items.length);
								knock(12);
							}}
						/>
					</>
				)}
				<div className="cv-composer-end">
					{isNote ? null : (
						<>
							<Press
								className="cv-board-tool"
								aria-label={t("undo")}
								disabled={!canUndo}
								onClick={() => {
									setSelected(undefined);
									dispatch({ type: "undo" });
									knock();
								}}
							>
								<Icon icon="mingcute:back-2-line" />
							</Press>
							<Press
								className="cv-board-tool"
								aria-label={t("larger")}
								aria-haspopup="dialog"
								onPointerEnter={() => void loadStudio()}
								onClick={() => {
									setSelected(undefined);
									setWasOpen(true);
									setIsOpen(true);
								}}
							>
								<Icon icon="mingcute:fullscreen-line" />
							</Press>
						</>
					)}
					{postButton}
				</div>
				<p id={hint} className="cv-board-message" role="status">
					{message}
				</p>
			</div>
			<input
				className="cv-board-trap"
				name="website"
				tabIndex={-1}
				aria-hidden="true"
				autoComplete="off"
				value={website}
				onChange={(event) => setWebsite(event.target.value)}
			/>
			{wasOpen ? (
				<Studio
					open={isOpen}
					onOpenChange={setIsOpen}
					state={state}
					pen={pen}
					onPen={setPen}
					color={color}
					onColor={setColor}
					onFull={onFull}
					message={message}
				>
					<form
						className="cv-board-sign"
						onSubmit={(event) => {
							// The form on the page would hear it too.
							event.stopPropagation();
							void submit(event);
						}}
					>
						{nameField}
						{postButton}
					</form>
				</Studio>
			) : null}
		</form>
	);
}
