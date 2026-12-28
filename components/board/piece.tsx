"use client";

import { useLocale, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import type { Post } from "@/lib/board/post";
import { CutSticker, Sticker } from "./sticker";

/** Everybody puts a piece on the wall a little differently. */
const turnOf = (id: number, most: number) =>
	(((Math.abs(id) * 37) % 11) / 5 - 1) * most;

/** A character of Chinese or Japanese is as wide as two letters. */
const lengthOf = (text: string) =>
	[...text].reduce(
		(sum, char) => sum + (char > "\u2e80" ? 2 : char === "\n" ? 16 : 1),
		0,
	);

/** Few words are written large, as on real notes. */
export function sizeOf(text: string) {
	const length = lengthOf(text);
	if (length <= 24) return "large";
	if (length <= 64) return "medium";
	return length <= 120 ? "small" : undefined;
}

/** The paper of a note, whose shadow follows the turned corner, and its tape. */
export const StickyPaper = ({ askew }: { askew?: number }) => (
	<>
		<span className="cv-sticky-paper" aria-hidden="true">
			<span />
		</span>
		<span
			className="cv-tape"
			style={{ "--askew": askew && `${askew}deg` } as CSSProperties}
			aria-hidden="true"
		/>
	</>
);

/** The papers of the notes, from white to a light grey. */
const PAPERS = 3;

/** A sticky note with a few words, or a sticker. */
export function Piece({ post, status }: { post: Post; status?: string }) {
	const t = useTranslations("board");
	const locale = useLocale();
	const date = new Date(post.at);
	const isThisYear = date.getFullYear() === new Date().getFullYear();
	const name = post.name || t("nameless");
	const isNote = post.kind === "note";

	return (
		<figure
			className={isNote ? "cv-slip cv-sticky" : "cv-sticker-piece"}
			data-paper={isNote ? Math.abs(post.id * 5) % PAPERS : undefined}
			data-size={isNote ? sizeOf(post.text) : undefined}
			style={{ rotate: `${turnOf(post.id, isNote ? 1.5 : 4)}deg` }}
		>
			{isNote ? (
				<>
					<StickyPaper askew={turnOf(post.id * 7 + 3, 3.5)} />
					<blockquote>{post.text}</blockquote>
				</>
			) : (
				<Sticker items={post.items} label={t("stickerBy", { name })} />
			)}
			<figcaption>
				<span>{name}</span>
				{status ? (
					<span>{status}</span>
				) : (
					<time dateTime={date.toISOString()}>
						{new Intl.DateTimeFormat(locale, {
							year: isThisYear ? undefined : "numeric",
							month: "short",
							day: "numeric",
						}).format(date)}
					</time>
				)}
			</figcaption>
		</figure>
	);
}

/**
 * What a visitor has just put up. It stays where it was made, as large and with
 * the same lines, and only the tools beside it are gone (see `Composer`).
 */
export function OwnPiece({ post }: { post: Post }) {
	const t = useTranslations("board");
	const name = post.name || t("nameless");
	const signature = (
		<figcaption className="cv-own-sign">
			<span>{name}</span>
			<span>{t("mine")}</span>
		</figcaption>
	);

	return (
		<>
			{post.kind === "note" ? (
				<figure
					className="cv-slip cv-own-up cv-sticky"
					data-size={sizeOf(post.text)}
				>
					<StickyPaper />
					<blockquote>{post.text}</blockquote>
					{signature}
				</figure>
			) : (
				<figure className="cv-own-sticker cv-own-up">
					<CutSticker items={post.items} label={t("stickerBy", { name })} />
					{signature}
				</figure>
			)}
			<p className="cv-board-message cv-locale-sans" role="status">
				{t("got")}
			</p>
		</>
	);
}
