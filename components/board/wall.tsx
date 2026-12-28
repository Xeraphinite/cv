"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Draft, Post } from "@/lib/board/post";
import "./board.css";
import { Composer } from "./composer";
import { lengthOf, Piece } from "./piece";

export interface WallPage {
	posts: Post[];
	more: boolean;
}

/** Names are signed in print. They may hold any character, so Google cuts it. */
const PRINT =
	"https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400&display=swap";

/** The hand that can write whatever a visitor writes, in small slices. */
export function WallHand() {
	return (
		<>
			<link rel="stylesheet" href="/fonts/hand/hand.css" />
			<link rel="stylesheet" href={PRINT} />
		</>
	);
}

/** The wall has rows of one pixel, and a place takes as many as it is high. */
export function Place({
	isWide = false,
	isNew = false,
	children,
}: {
	isWide?: boolean;
	isNew?: boolean;
	children: ReactNode;
}) {
	const place = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const target = place.current;
		const content = target?.firstElementChild;
		if (!target || !content) return;
		let frame = 0;
		const measure = () => {
			target.style.gridRowEnd = `span ${Math.ceil(content.clientHeight)}`;
		};
		// A place that moves the others in the middle of a report makes browsers complain.
		const observer = new ResizeObserver(() => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(measure);
		});
		measure();
		observer.observe(content);
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
		};
	}, []);

	return (
		<div
			ref={place}
			className="cv-place"
			data-wide={isWide || undefined}
			data-new={isNew || undefined}
		>
			<div>{children}</div>
		</div>
	);
}

/** A long note takes two columns. */
export const isWide = ({ kind, text }: Post) =>
	kind === "note" && lengthOf(text) > 130;

export default function Wall({
	first,
	isTrial,
}: {
	first: WallPage;
	isTrial: boolean;
}) {
	const t = useTranslations("board");
	const [posts, setPosts] = useState(first.posts);
	const [more, setMore] = useState(first.more);
	/** What this visitor has just left. Nobody else sees it yet. */
	const [mine, setMine] = useState<Post[]>([]);

	const add = (draft: Draft) =>
		setMine((now) => [
			{ ...draft, id: -now.length - 1, at: Date.now() },
			...now,
		]);

	const loadMore = async () => {
		const response = await fetch(`/api/board?before=${posts.at(-1)?.id}`);
		const page = (await response.json()) as WallPage;
		setPosts((now) => [...now, ...(page.posts ?? [])]);
		setMore(Boolean(page.more));
	};

	return (
		<>
			<WallHand />
			<div className="cv-wall">
				<Place isWide>
					<Composer isTrial={isTrial} onPost={add} />
				</Place>
				{mine.map((post) => (
					<Place key={post.id} isWide={isWide(post)} isNew>
						<Piece post={post} status={t("mine")} />
					</Place>
				))}
				{posts.map((post) => (
					<Place key={post.id} isWide={isWide(post)}>
						<Piece post={post} />
					</Place>
				))}
			</div>
			{!posts.length && !mine.length ? (
				<p className="cv-wall-first">{t("first")}</p>
			) : null}
			{more ? (
				<button
					type="button"
					className="cv-wall-more cv-locale-sans"
					data-sound="page"
					onClick={() => void loadMore()}
				>
					{t("more")}
				</button>
			) : null}
		</>
	);
}
