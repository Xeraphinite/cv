"use client";

import { type CSSProperties, type FormEvent, useId } from "react";
import { ReadingSection } from "@/components/layout/reading-text";
import { DotModel } from "@/components/ui/dot-model";
import { FillIcon } from "@/components/ui/fill-icon";
import { SectionTitle } from "@/components/ui/section-title";
import { agoOf } from "@/lib/ago";
import type { Post } from "@/lib/board/post";
import "./board.css";
import { useDesk } from "./desk-room";
import { Piece, StickyPaper } from "./piece";
import { Place, WallHand } from "./wall";

/** So many of those that wait lie beside the one under the lamp. */
const IN_SIGHT = 9;

const what = (post: Post) =>
	`${post.name || "没有留名"}的${post.kind === "note" ? "便签" : "贴纸"}`;

const outcomes = {
	shown: "贴上去了",
	waiting: "拿下来了",
	removed: "扔掉了",
};

/** The lamp, lit as long as something waits, and what is on the desk in a word. */
export function DeskCorner() {
	const { lists } = useDesk();
	return (
		<div className="cv-desk-corner">
			<DotModel scene="lamp" playing={Boolean(lists?.waiting.posts.length)} />
			<DeskState />
		</div>
	);
}

function DeskState() {
	const { lists, leave } = useDesk();
	if (!lists) return null;
	const count = lists.waiting.posts.length;
	return (
		<div lang="zh" className="cv-desk-state">
			<p>
				{count
					? `还有 ${count}${lists.waiting.more ? " 多" : ""} 张没看。`
					: "都看完了，可以关灯了。"}
			</p>
			<button
				type="button"
				className="cv-contact-link group"
				data-sound="release"
				onClick={leave}
			>
				<FillIcon line="mingcute:lock-line" fill="mingcute:lock-fill" />
				锁上
			</button>
		</div>
	);
}

/** Whoever comes here writes the key on a note first. */
function Lock() {
	const { open, trouble } = useDesk();
	const field = useId();
	return (
		<form
			className="cv-desk-top"
			onSubmit={(event: FormEvent<HTMLFormElement>) => {
				event.preventDefault();
				void open(String(new FormData(event.currentTarget).get("key")));
			}}
		>
			<div>
				<div className="cv-slip cv-sticky" data-size="medium">
					<StickyPaper />
					<label htmlFor={field}>口令是？</label>
					<input
						id={field}
						type="password"
						name="key"
						placeholder="写在这里"
						autoComplete="current-password"
						required
					/>
				</div>
			</div>
			<div className="cv-desk-tools cv-locale-sans">
				<button type="submit" className="cv-board-post">
					坐下
				</button>
			</div>
			<p className="cv-desk-last cv-locale-sans" role="status">
				{trouble}
			</p>
		</form>
	);
}

/** Those that wait: one under the lamp, and the others small beside it. */
function Waiting({ posts, more }: { posts: Post[]; more: boolean }) {
	const { decide, last, pick, picked, takeBack, trouble } = useDesk();
	const top = posts.find((post) => post.id === picked) ?? posts[0];
	const others = posts.filter((post) => post !== top);

	return (
		<div className="cv-desk-table">
			<div className="cv-desk-top">
				{top ? (
					<div
						key={top.id}
						style={{ "--place": `piece-${top.id}` } as CSSProperties}
					>
						<Piece
							post={top}
							status={agoOf((Date.now() - top.at) / 60_000, "zh")}
						/>
					</div>
				) : (
					<div>
						<div className="cv-slip cv-sticky cv-desk-clear" data-size="medium">
							<StickyPaper />
							<p>桌上什么也没有。</p>
						</div>
					</div>
				)}
				{top ? (
					<div className="cv-desk-tools cv-locale-sans">
						<button
							type="button"
							className="cv-board-post"
							data-sound="press"
							onClick={() => decide(top, "waiting", "shown")}
						>
							贴上去
						</button>
						<button
							type="button"
							className="cv-wall-more"
							data-sound="page"
							onClick={() => decide(top, "waiting", "removed")}
						>
							不要
						</button>
					</div>
				) : null}
				<p className="cv-desk-last cv-locale-sans" role="status">
					{trouble ||
						(last ? (
							<>
								<span>
									{what(last.post)}
									{outcomes[last.to]}。
								</span>
								<button type="button" data-sound="release" onClick={takeBack}>
									放回去
								</button>
							</>
						) : null)}
				</p>
			</div>
			{others.length ? (
				<div className="cv-desk-others">
					<p className="cv-locale-sans">
						后面还有 {others.length}
						{more ? " 多" : ""} 张
					</p>
					<ul>
						{others.slice(0, IN_SIGHT).map((post) => (
							<li key={post.id}>
								<div
									inert
									style={{ "--place": `piece-${post.id}` } as CSSProperties}
								>
									<Piece post={post} />
								</div>
								<button
									type="button"
									aria-label={`先看${what(post)}`}
									data-sound="page"
									onClick={() => pick(post)}
								/>
							</li>
						))}
					</ul>
				</div>
			) : null}
		</div>
	);
}

/**
 * The desk of the owner, who alone has the key: what waits, and what hangs on
 * the wall. It is in Chinese only.
 */
export function Desk() {
	const { decide, isLocked, lists } = useDesk();

	return (
		<div lang="zh" className="cv-desk cv-sections-stack">
			<WallHand />
			{lists ? (
				<>
					<ReadingSection id="waiting">
						<SectionTitle icon="waiting">等我看</SectionTitle>
						<Waiting {...lists.waiting} />
					</ReadingSection>
					<ReadingSection id="shown">
						<SectionTitle icon="wall">在墙上</SectionTitle>
						{lists.shown.posts.length ? (
							<div className="cv-wall">
								{lists.shown.posts.map((post) => (
									<Place key={post.id} name={`piece-${post.id}`}>
										<Piece post={post} />
										<button
											type="button"
											className="cv-wall-more cv-desk-down cv-locale-sans"
											aria-label={`拿下来：${what(post)}`}
											data-sound="page"
											onClick={() => decide(post, "shown", "waiting")}
										>
											拿下来
										</button>
									</Place>
								))}
							</div>
						) : (
							<p>墙上还没有东西。</p>
						)}
						{lists.shown.more ? (
							<p className="cv-desk-more">更早的还在墙上，这里只放最近的。</p>
						) : null}
					</ReadingSection>
				</>
			) : isLocked ? (
				<ReadingSection id="waiting">
					<SectionTitle icon="privacy">留言板的桌子</SectionTitle>
					<Lock />
				</ReadingSection>
			) : null}
		</div>
	);
}
