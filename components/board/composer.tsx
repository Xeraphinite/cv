"use client";

import { useLocale, useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { type FormEvent, useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import {
	type Draft,
	type Item,
	type Kind,
	MAX_NAME,
	MAX_TEXT,
	readDraft,
} from "@/lib/board/post";
import { playSoftly } from "@/lib/sound";
import { knock } from "@/lib/touch";
import { StickyPaper } from "./piece";
import { Press } from "./press";
import { Sheet } from "./sheet";
import { Colors } from "./tools";
import { useDraft } from "./use-draft";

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

/**
 * The empty piece at the start of the wall. A visitor types a note on it, or
 * draws a sticker, here or on a sheet as large as the window.
 */
export function Composer({
	isTrial,
	onPost,
}: {
	/** Shows how it works and sends nothing. */
	isTrial: boolean;
	onPost: (draft: Draft) => void;
}) {
	const t = useTranslations("board");
	const locale = useLocale();
	const hint = useId();
	const state = useDraft();
	const { draft, canUndo, dispatch } = state;
	const [pen, setPen] = useState(1);
	const [color, setColor] = useState(0);
	const [isOpen, setIsOpen] = useState(false);
	const [wasOpen, setWasOpen] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [trouble, setTrouble] = useState<Trouble>();
	const [isSent, setIsSent] = useState(false);
	const [website, setWebsite] = useState("");
	const isNote = draft.kind === "note";
	const ready = readDraft(draft);

	const write = (change: Partial<Draft>) => {
		setTrouble(undefined);
		setIsSent(false);
		dispatch({ type: "write", change });
	};
	const draw = (items: Item[]) => {
		setTrouble(undefined);
		setIsSent(false);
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
		setIsOpen(false);
		setIsSent(true);
		onPost(ready);
		dispatch({ type: "sent" });
		playSoftly("success");
		knock([8, 50, 14]);
	};

	const message = trouble ? t(trouble) : undefined;
	/** The last row, here and below the large sheet. */
	const signature = (
		<form className="cv-board-sign" onSubmit={submit}>
			<input
				className="cv-board-name"
				aria-label={t("name")}
				placeholder={t("name")}
				autoComplete="off"
				maxLength={MAX_NAME}
				value={draft.name}
				onChange={(event) => write({ name: event.target.value })}
			/>
			<input
				className="cv-board-trap"
				name="website"
				tabIndex={-1}
				aria-hidden="true"
				autoComplete="off"
				value={website}
				onChange={(event) => setWebsite(event.target.value)}
			/>
			<button
				type="submit"
				className="cv-board-post"
				disabled={!ready || isSending}
				data-sound="press"
			>
				{t(isSending ? "posting" : "post")}
			</button>
		</form>
	);

	return (
		<div className="cv-composer cv-locale-sans">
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
				<div className="cv-board-paper cv-sticky">
					<StickyPaper />
					<textarea
						lang={locale}
						aria-label={t("note")}
						aria-describedby={hint}
						placeholder={t("writeHere")}
						maxLength={MAX_TEXT}
						value={draft.text}
						onChange={(event) => write({ text: event.target.value })}
					/>
				</div>
			) : (
				<>
					<Sheet
						items={draft.items}
						onItems={draw}
						onFull={onFull}
						tool="pen"
						pen={pen}
						color={color}
						label={t("sheet")}
					>
						{t("drawHere")}
					</Sheet>
					<div className="cv-composer-tools">
						<Colors
							color={color}
							onColor={(next) => {
								setColor(next);
								knock();
							}}
						/>
						<Press
							className="cv-board-tool"
							aria-label={t("undo")}
							disabled={!canUndo}
							onClick={() => {
								dispatch({ type: "undo" });
								knock();
							}}
						>
							<Icon icon="mingcute:back-2-line" />
						</Press>
						<Press
							className="cv-board-tool cv-board-tool-wide"
							aria-haspopup="dialog"
							onPointerEnter={() => void loadStudio()}
							onClick={() => {
								setWasOpen(true);
								setIsOpen(true);
							}}
						>
							<Icon icon="mingcute:fullscreen-line" />
							{t("larger")}
						</Press>
					</div>
				</>
			)}
			{signature}
			<p id={hint} className="cv-board-message" role="status">
				{message ?? (isSent ? t("got") : null)}
			</p>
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
					{signature}
				</Studio>
			) : null}
		</div>
	);
}
