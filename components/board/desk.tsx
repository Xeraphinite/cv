"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import type { Post } from "@/lib/board/post";
import "./board.css";
import { Piece } from "./piece";
import { isWide, Place, WallHand, type WallPage } from "./wall";

const STORAGE_KEY = "minimal-cv-desk-key-v1";

type To = "waiting" | "shown" | "removed";

const troubles: Record<number, string> = {
	401: "口令不对。",
	429: "试错太多次了，过一小时再来。",
	503: "留言板还没有开：请先在 Cloudflare 绑定数据库 BOARD，并设置至少 8 个字符的 BOARD_KEY。",
};

/**
 * The desk of the owner, who alone has the key: what waits, and what hangs on
 * the wall. It is in Chinese only.
 */
export function Desk({ home }: { home: string }) {
	const [key, setKey] = useState("");
	const [lists, setLists] = useState<Record<"waiting" | "shown", WallPage>>();
	const [trouble, setTrouble] = useState("");

	const ask = useCallback(async (withKey: string, body?: object) => {
		const response = await fetch("/api/board/desk", {
			method: body ? "POST" : "GET",
			headers: { Authorization: `Bearer ${encodeURIComponent(withKey)}` },
			body: body && JSON.stringify(body),
		}).catch(() => undefined);
		setTrouble(
			response?.ok
				? ""
				: (troubles[response?.status ?? 0] ?? "没有连上，再试一次。"),
		);
		return response?.ok ? response.json() : undefined;
	}, []);

	const open = useCallback(
		async (withKey: string) => {
			const answer = await ask(withKey);
			if (!answer) return;
			setLists(answer);
			setKey(withKey);
			try {
				localStorage.setItem(STORAGE_KEY, withKey);
			} catch {
				// It is asked for again next time.
			}
		},
		[ask],
	);

	useEffect(() => {
		let saved: string | null = null;
		try {
			saved = localStorage.getItem(STORAGE_KEY);
		} catch {
			// Then it has to be typed.
		}
		if (saved) void open(saved);
	}, [open]);

	const decide = async (post: Post, to: To) => {
		if (to === "removed" && !window.confirm("删掉就找不回来了，确定不要吗？"))
			return;
		if (await ask(key, { id: post.id, to })) await open(key);
	};

	const pieces = (page: WallPage, tools: [string, To][], none: string) => (
		<>
			{page.posts.length ? (
				<div className="cv-wall">
					{page.posts.map((post) => (
						<Place key={post.id} isWide={isWide(post)}>
							<Piece post={post} />
							<div className="cv-desk-tools cv-locale-sans">
								{tools.map(([label, to]) => (
									<button
										key={to}
										type="button"
										className={
											to === "shown" ? "cv-board-post" : "cv-wall-more"
										}
										onClick={() => void decide(post, to)}
									>
										{label}
									</button>
								))}
							</div>
						</Place>
					))}
				</div>
			) : (
				<p>{none}</p>
			)}
			{page.more ? <p>还有更早的，处理完这些就会出来。</p> : null}
		</>
	);

	return (
		<div lang="zh" className="cv-desk">
			<WallHand />
			<Link href={home} prefetch={false} className="cv-locale-sans">
				返回首页
			</Link>
			<h1 className="cv-section-title">留言板的桌子</h1>
			<p role="status">{trouble}</p>
			{lists ? (
				<>
					<h2 className="cv-section-title">等你看</h2>
					{pieces(
						lists.waiting,
						[
							["贴上去", "shown"],
							["不要", "removed"],
						],
						"都看完了。",
					)}
					<h2 className="cv-section-title">已经在墙上</h2>
					{pieces(
						lists.shown,
						[
							["拿下来", "waiting"],
							["删掉", "removed"],
						],
						"墙上还没有东西。",
					)}
				</>
			) : (
				<form
					className="cv-board-sign"
					onSubmit={(event: FormEvent<HTMLFormElement>) => {
						event.preventDefault();
						void open(String(new FormData(event.currentTarget).get("key")));
					}}
				>
					<input
						className="cv-board-name"
						type="password"
						name="key"
						aria-label="口令"
						placeholder="口令"
						autoComplete="current-password"
						required
					/>
					<button type="submit" className="cv-board-post cv-locale-sans">
						坐下
					</button>
				</form>
			)}
		</div>
	);
}
