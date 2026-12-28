"use client";

import { useTranslations } from "next-intl";
import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { flushSync } from "react-dom";
import type { Draft, Post } from "@/lib/board/post";
import "./board.css";
import { Composer } from "./composer";
import { lengthOf, OwnPiece, Piece } from "./piece";
import { useDraft } from "./use-draft";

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
	name,
	isWide = false,
	children,
}: {
	/** Its name while the wall is rearranged. */
	name?: string;
	isWide?: boolean;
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
			style={{ "--place": name } as CSSProperties}
		>
			<div>{children}</div>
		</div>
	);
}

/** A long note takes two columns. */
export const isWide = ({ kind, text }: Post) =>
	kind === "note" && lengthOf(text) > 130;

/** Lets every place glide to where it goes, when something new needs room. */
function rearrange(change: () => void) {
	const now = () => flushSync(change);
	if (
		!document.startViewTransition ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	) {
		now();
		return;
	}
	const root = document.documentElement;
	root.dataset.wall = "moving";
	document
		.startViewTransition(now)
		.finished.finally(() => delete root.dataset.wall);
}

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
	const state = useDraft();
	/** What this visitor has just left. Nobody else sees it yet. */
	const [mine, setMine] = useState<Post[]>([]);

	/** The piece stays, and an empty one comes after it. */
	const add = (draft: Draft) =>
		rearrange(() => {
			setMine((now) => [
				...now,
				{ ...draft, id: -now.length - 1, at: Date.now() },
			]);
			state.dispatch({ type: "sent" });
		});
	const places: (Post | undefined)[] = [...mine, undefined];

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
				{places.map((post, i) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: a piece takes over the place of the empty one.
					<Place key={`own-${i}`} name={`own-${i}`} isWide>
						{post ? (
							<OwnPiece post={post} />
						) : (
							<Composer state={state} isTrial={isTrial} onPost={add} />
						)}
					</Place>
				))}
				{posts.map((post) => (
					<Place key={post.id} name={`piece-${post.id}`} isWide={isWide(post)}>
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
