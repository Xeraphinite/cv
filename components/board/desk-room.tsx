"use client";

import {
	createContext,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import type { Post } from "@/lib/board/post";
import { rearrange } from "./rearrange";
import type { WallPage } from "./wall";

const STORAGE_KEY = "minimal-cv-desk-key-v1";
/** For so long a note that is thrown away can be taken back. */
const REGRET_MS = 8000;

type Pile = "waiting" | "shown";
type To = Pile | "removed";
type Lists = Record<Pile, WallPage>;

interface Decision {
	post: Post;
	from: Pile;
	to: To;
}

const troubles: Record<number, string> = {
	401: "口令不对。",
	429: "试错太多次了，过一小时再来。",
	503: "留言板还没有开：请先在 Cloudflare 绑定数据库 BOARD，并设置至少 8 个字符的 BOARD_KEY。",
};

async function ask(key: string, body?: object) {
	const response = await fetch("/api/board/desk", {
		method: body ? "POST" : "GET",
		headers: { Authorization: `Bearer ${encodeURIComponent(key)}` },
		body: body && JSON.stringify(body),
		// What is decided last still arrives when the page is closed.
		keepalive: Boolean(body),
	}).catch(() => undefined);
	return response?.ok
		? { answer: await response.json() }
		: { trouble: troubles[response?.status ?? 0] ?? "没有连上，再试一次。" };
}

const without = (page: WallPage, id: number): WallPage => ({
	...page,
	posts: page.posts.filter((post) => post.id !== id),
});

/** The newest first, as the server has them. */
const withPost = (page: WallPage, post: Post): WallPage => ({
	...page,
	posts: [...without(page, post.id).posts, post].sort((a, b) => b.id - a.id),
});

function moved(lists: Lists, { post, from, to }: Decision): Lists {
	const left = { ...lists, [from]: without(lists[from], post.id) };
	return to === "removed" ? left : { ...left, [to]: withPost(left[to], post) };
}

function useRoom() {
	const [lists, setLists] = useState<Lists>();
	/** Until the kept key has been tried, there is nothing to show. */
	const [isLocked, setIsLocked] = useState(false);
	const [trouble, setTrouble] = useState("");
	const [last, setLast] = useState<Decision>();
	const [picked, setPicked] = useState<number>();
	const key = useRef("");
	/** Thrown away, but the server does not know it yet. */
	const thrown = useRef<{ id: number; timer: number }>(undefined);
	/** A second press does not count before the page shows what the first did. */
	const isMoving = useRef(false);

	const open = useCallback(async (given: string) => {
		const { answer, trouble } = await ask(given);
		setTrouble(trouble ?? "");
		if (!answer) {
			setIsLocked(!key.current);
			return;
		}
		key.current = given;
		setIsLocked(false);
		const id = thrown.current?.id;
		setLists(
			id === undefined
				? answer
				: { ...answer, waiting: without(answer.waiting, id) },
		);
		try {
			localStorage.setItem(STORAGE_KEY, given);
		} catch {
			// It is asked for again next time.
		}
	}, []);

	const tell = useCallback(
		async (id: number, to: To, isShort?: boolean) => {
			const { trouble } = await ask(key.current, { id, to });
			// The server knows best what is where, and which older ones move up.
			if (trouble || isShort) await open(key.current);
			if (trouble) setTrouble(trouble);
		},
		[open],
	);

	const throwAway = useCallback(() => {
		if (!thrown.current) return;
		const { id, timer } = thrown.current;
		window.clearTimeout(timer);
		thrown.current = undefined;
		setLast((now) => (now?.post.id === id ? undefined : now));
		void tell(id, "removed");
	}, [tell]);

	useEffect(() => {
		let saved: string | null = null;
		try {
			saved = localStorage.getItem(STORAGE_KEY);
		} catch {
			// Then it has to be typed.
		}
		if (saved) void open(saved);
		else setIsLocked(true);

		const look = () => {
			if (document.visibilityState === "visible" && key.current)
				void open(key.current);
		};
		document.addEventListener("visibilitychange", look);
		window.addEventListener("pagehide", throwAway);
		return () => {
			document.removeEventListener("visibilitychange", look);
			window.removeEventListener("pagehide", throwAway);
			throwAway();
		};
	}, [open, throwAway]);

	const waiting = lists?.waiting.posts.length;
	useEffect(() => {
		if (waiting === undefined) return;
		const { title } = document;
		if (waiting) document.title = `（${waiting}）${title}`;
		return () => {
			document.title = title;
		};
	}, [waiting]);

	return useMemo(() => {
		const change = (what: () => void) => {
			isMoving.current = true;
			void rearrange(what, "desk").finally(() => {
				isMoving.current = false;
			});
		};
		const decide = (post: Post, from: Pile, to: To) => {
			if (!lists || isMoving.current) return;
			throwAway();
			const decision = { post, from, to };
			// The next one in the row comes under the lamp.
			const { posts } = lists.waiting;
			const next = posts[posts.findIndex(({ id }) => id === post.id) + 1];
			change(() => {
				setLists((now) => now && moved(now, decision));
				setLast(decision);
				setPicked(to === "waiting" ? post.id : next?.id);
			});
			if (to === "removed") {
				const timer = window.setTimeout(throwAway, REGRET_MS);
				thrown.current = { id: post.id, timer };
			} else void tell(post.id, to, lists[from].more);
		};

		return {
			lists,
			isLocked,
			trouble,
			last,
			picked,
			open,
			decide,
			takeBack() {
				if (!last || isMoving.current) return;
				const { post, from, to } = last;
				change(() => {
					setLists(
						(now) =>
							now &&
							(to === "removed"
								? { ...now, [from]: withPost(now[from], post) }
								: moved(now, { post, from: to, to: from })),
					);
					setLast(undefined);
					setPicked(post.id);
				});
				if (to === "removed") {
					window.clearTimeout(thrown.current?.timer);
					thrown.current = undefined;
				} else void tell(post.id, from);
			},
			pick: (post: Post) => change(() => setPicked(post.id)),
			leave() {
				throwAway();
				key.current = "";
				setLists(undefined);
				setLast(undefined);
				setIsLocked(true);
				try {
					localStorage.removeItem(STORAGE_KEY);
				} catch {
					// Nothing was kept.
				}
			},
		};
	}, [isLocked, last, lists, open, picked, tell, throwAway, trouble]);
}

const Room = createContext<ReturnType<typeof useRoom> | undefined>(undefined);

export function useDesk() {
	const room = use(Room);
	if (!room) throw new Error("The desk stands in its room.");
	return room;
}

/** Both columns of the page know what lies on the desk. */
export function DeskRoom({ children }: { children: ReactNode }) {
	return <Room value={useRoom()}>{children}</Room>;
}
