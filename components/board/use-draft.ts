import { useEffect, useReducer } from "react";
import { type Draft, type Item, readDraft } from "@/lib/board/post";

const STORAGE_KEY = "minimal-cv-board-draft-v1";
const SAVE_AFTER_MS = 300;
/** Each step keeps only the list of the items, so many steps are cheap. */
const MAX_STEPS = 300;

interface State {
	draft: Draft;
	past: Item[][];
	future: Item[][];
	/** Steps with the same name in a row are one, such as mixing a colour. */
	step?: string;
}

type Action =
	| { type: "write"; change: Partial<Pick<Draft, "kind" | "name" | "text">> }
	| { type: "draw"; items: Item[]; step?: string }
	| { type: "undo" | "redo" | "sent" };

const empty: Draft = { kind: "note", name: "", text: "", items: [] };

function reduce({ draft, past, future, step }: State, action: Action): State {
	switch (action.type) {
		case "write":
			return { draft: { ...draft, ...action.change }, past, future };
		case "draw":
			return {
				draft: { ...draft, items: action.items },
				past:
					action.step && action.step === step
						? past
						: [...past, draft.items].slice(-MAX_STEPS),
				future: [],
				step: action.step,
			};
		case "undo":
		case "redo": {
			const [from, to] =
				action.type === "undo" ? [past, future] : [future, past];
			const items = from.at(-1);
			if (!items) return { draft, past, future };
			const [less, more] = [from.slice(0, -1), [...to, draft.items]];
			return {
				draft: { ...draft, items },
				past: action.type === "undo" ? less : more,
				future: action.type === "undo" ? more : less,
			};
		}
		case "sent":
			// The other piece, a note or a sticker, may still be half done.
			return draft.kind === "note"
				? { draft: { ...draft, text: "" }, past, future }
				: { draft: { ...draft, items: [] }, past: [], future: [] };
	}
}

function restore(): State {
	let draft = empty;
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
		if (saved) {
			draft = {
				kind: saved.kind === "sticker" ? "sticker" : "note",
				name: String(saved.name ?? ""),
				text: String(saved.text ?? ""),
				items: readDraft({ kind: "sticker", items: saved.items })?.items ?? [],
			};
		}
	} catch {
		// Without storage a visit begins with an empty sheet.
	}
	return { draft, past: [], future: [] };
}

/** What a visitor is about to leave. It stays on the device until it is sent. */
export function useDraft() {
	const [state, dispatch] = useReducer(reduce, undefined, restore);
	const { draft } = state;

	useEffect(() => {
		const save = () => {
			try {
				if (draft.name || draft.text || draft.items.length)
					localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
				else localStorage.removeItem(STORAGE_KEY);
			} catch {
				// The sheet still works for this visit.
			}
		};
		const timeout = window.setTimeout(save, SAVE_AFTER_MS);
		window.addEventListener("pagehide", save);
		return () => {
			window.clearTimeout(timeout);
			window.removeEventListener("pagehide", save);
		};
	}, [draft]);

	return {
		draft,
		canUndo: state.past.length > 0,
		canRedo: state.future.length > 0,
		dispatch,
	};
}

export type DraftState = ReturnType<typeof useDraft>;
