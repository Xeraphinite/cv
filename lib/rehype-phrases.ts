import {
	breaksAlone,
	CJK,
	JOINER,
	languageOf,
	NBSP,
	phraseEnds,
	sizeOf,
	tieName,
	tieSpaces,
} from "./phrases";

interface Node {
	type: string;
	name?: string;
	tagName?: string;
	value?: string;
	properties?: Record<string, unknown>;
	attributes?: { name?: string; value?: unknown }[];
	children?: Node[];
}

/** A name or a link in a text. Its words count, but it is not taken apart. */
interface Piece {
	node: Node;
	text: string;
	start: number;
	solid: boolean;
}

/** A wider name may go to the next line without the word before it. */
const LONG_NAME = 9;
/** The same with the word before it, beside a model on a phone. */
const LONG_GROUP = 10;
/** The width of `<New />`, in characters like the names. */
const NEW_SIZE = 2.5;
/** Names and pictures that hold on to the comma after them. */
const NAMES = new Set(["Toy", "Skill", "BioMark", "InkEmoji", "New", "a"]);
const MARKS = /^([、。，．！？：；…）」』】》〉”’,.;:!?)]+)([^]*)$/u;
const INLINE = new Set(["strong", "em", "del"]);
const CODE = new Set(["code", "pre", "math"]);
/** A Chinese or Japanese name with a space in it, or a very long one. */
const breaksInside = (name: string) =>
	CJK.test(name) && (/[ \u200b]/.test(name) || name.length > 11);
/** Notes and pictures have no words of their own in the sentence. */
const SILENT = new Set(["SideNote", "Flag"]);
const BOXES = new Set(["SpokenName", "HandName", "Say"]);

const isElement = (node: Node) =>
	node.type === "element" || node.type.startsWith("mdxJsx");
const nameOf = (node: Node) => node.tagName ?? node.name ?? "";

function wordsOf(node: Node): string {
	if (node.type === "text") return node.value ?? "";
	if (SILENT.has(nameOf(node))) return "";
	const own = node.attributes?.find(({ name }) =>
		["text", "name"].includes(name ?? ""),
	)?.value;
	return typeof own === "string"
		? own
		: (node.children ?? []).map(wordsOf).join("");
}

/** Only text inside, so that a component still gets a plain string. */
function tieNames(node: Node, locale: string) {
	for (const child of node.children ?? []) {
		if (child.type === "text") {
			child.value = tieSpaces(tieName(child.value ?? "", locale), locale);
		}
	}
}

function collect(parent: Node, pieces: Piece[], locale: string) {
	for (const node of parent.children ?? []) {
		if (isElement(node) && INLINE.has(nameOf(node))) {
			collect(node, pieces, locale);
			continue;
		}
		// A note is a text of its own.
		if (SILENT.has(nameOf(node))) arrange(node, locale);
		const last = pieces.at(-1);
		pieces.push({
			node,
			text: wordsOf(node),
			start: last ? last.start + last.text.length : 0,
			solid: node.type !== "text",
		});
	}
}

const hold = (children: Node[]): Node => ({
	type: "element",
	tagName: "span",
	properties: { className: ["cv-held"] },
	children,
});
const wbr = (): Node => ({
	type: "element",
	tagName: "wbr",
	properties: {},
	children: [],
});

/**
 * Safari may start a line with the comma after a name, and every browser may
 * start one with `<New />`, because these are boxes to them.
 */
function closeUp(parent: Node) {
	const children: Node[] = [];
	const isHeld = (node: Node) =>
		nameOf(node) === "span" && node.properties?.className !== undefined;
	/** The held group that ends here, or a new one around a short name. */
	const groupAt = (last?: Node) => {
		if (!last || last.type === "text") return;
		if (isHeld(last)) return last;
		const name = wordsOf(last);
		if (!NAMES.has(nameOf(last))) return;
		if (sizeOf(name) > LONG_NAME && !breaksInside(name)) return;
		const group = hold([last]);
		children[children.length - 1] = group;
		return group;
	};
	for (const node of parent.children ?? []) {
		if (nameOf(node) === "New") {
			const group = groupAt(children.at(-1));
			if (group) group.children?.push(node);
			else children.push({ type: "text", value: JOINER }, hold([node]));
			continue;
		}
		// A flag stays with its language. A joiner alone does not hold a picture.
		const last = children.at(-1);
		if (last && nameOf(last) === "Flag" && nameOf(node) === "wbr") continue;
		if (last && nameOf(last) === "Flag" && node.type === "text") {
			const [, first, others] = /^([^ ]*)([^]*)$/u.exec(node.value ?? "") ?? [];
			children.pop();
			children.push(hold([last, { type: "text", value: first }]));
			if (others) children.push({ type: "text", value: others });
			continue;
		}
		const [, marks, rest] =
			(node.type === "text" && MARKS.exec(node.value ?? "")) || [];
		const group = marks ? groupAt(children.at(-1)) : undefined;
		if (marks && group) {
			group.children?.push({ type: "text", value: marks });
			if (!breaksInside(wordsOf(group))) {
				group.properties = { className: ["cv-held", "cv-held-box"] };
			}
			if (rest) children.push({ type: "text", value: rest });
			continue;
		}
		if (INLINE.has(nameOf(node))) closeUp(node);
		children.push(node);
	}
	parent.children = children;
}

function arrange(block: Node, locale: string) {
	const pieces: Piece[] = [];
	collect(block, pieces, locale);
	const text = pieces.map((piece) => piece.text).join("");
	const solid = pieces.flatMap((piece) =>
		Array.from({ length: piece.text.length }, () => piece.solid),
	);
	const cjk = Boolean(languageOf(locale)) && CJK.test(text);
	const ends = cjk ? phraseEnds(text, locale, (i) => solid[i]) : undefined;
	/** What a text becomes: its phrases with the places to break between them. */
	const parts = new Map<Node, Node[]>();

	/** With the sticker that follows it. */
	const widthOf = (piece: Piece) =>
		sizeOf(piece.text) +
		(nameOf(pieces[pieces.indexOf(piece) + 1]?.node ?? piece.node) === "New"
			? NEW_SIZE
			: 0);
	for (const piece of pieces) {
		if (!ends) break;
		const before = text.slice(0, piece.start);
		if (!piece.solid || !before || /[（「『【《〈“‘(]\s*$/u.test(before)) {
			continue;
		}
		const phrase = Math.max(0, ...[...ends].filter((end) => end < piece.start));
		// A group that is wider than a line would break anywhere.
		if (
			/[、。，！？：；]$/u.test(before) ||
			(widthOf(piece) > LONG_NAME && !breaksInside(piece.text)) ||
			(sizeOf(before.slice(phrase)) + widthOf(piece) > LONG_GROUP &&
				!breaksInside(piece.text))
		) {
			ends.add(piece.start);
		}
	}

	for (const [i, piece] of pieces.entries()) {
		if (piece.solid) {
			const name = nameOf(piece.node);
			if (!CODE.has(name) && !SILENT.has(name)) tieNames(piece.node, locale);
			continue;
		}
		const tied = tieSpaces(piece.text, locale, i === pieces.length - 1);
		if (!ends) {
			piece.node.value = tied;
			continue;
		}
		const next = pieces[i + 1];
		// An emoji ends the sentence it belongs to.
		if (next && nameOf(next.node) === "InkEmoji") ends.delete(next.start);

		const out: Node[] = [];
		let run = "";
		const flush = () => {
			if (run) out.push({ type: "text", value: run });
			run = "";
		};
		for (let k = 0; k < tied.length; k++) {
			const at = piece.start + k;
			if (ends.has(at) && !/\s/.test(text[at - 1] ?? "") && at > 0) {
				flush();
				out.push(wbr());
			} else if (at > 0 && breaksAlone(text[at - 1], text[at])) run += JOINER;
			const character = tied[k];
			const beside =
				CJK.test(text[at - 1] ?? "") || CJK.test(text[at + 1] ?? "");
			run +=
				character === " " && beside && !ends.has(at + 1) ? NBSP : character;
		}
		flush();
		const after = piece.start + piece.text.length;
		if (next && ends.has(after) && !/\s$/.test(piece.text)) out.push(wbr());
		parts.set(piece.node, out);
	}

	if (!ends) {
		closeUp(block);
		return;
	}
	const rebuild = (parent: Node) => {
		const children: Node[] = [];
		for (const node of parent.children ?? []) {
			if (isElement(node) && INLINE.has(nameOf(node))) rebuild(node);
			const piece = pieces.find((candidate) => candidate.node === node);
			const last = children.at(-1);
			// The sign of a name is a picture, and only `nowrap` holds it to a word.
			if (
				piece?.solid &&
				(widthOf(piece) <= LONG_NAME || breaksInside(piece.text)) &&
				last?.type === "text" &&
				piece.start > 0 &&
				!ends.has(piece.start)
			) {
				children.pop();
				// A break may still come before the word.
				const word = (last.value ?? "").split(/(?<= )(?=[^ ]*$)/u);
				const held = word.pop() ?? "";
				if (word.length) children.push({ type: "text", value: word.join("") });
				children.push(hold([{ type: "text", value: held }, node]));
				continue;
			}
			const own = parts.get(node) ?? [node];
			// Browsers break after a box in a line, even before a space that holds.
			if (
				last?.name &&
				BOXES.has(last.name) &&
				own[0]?.value?.startsWith(NBSP)
			) {
				children.pop();
				children.push(hold([last, own[0]]), ...own.slice(1));
				continue;
			}
			children.push(...own);
		}
		parent.children = children;
	};
	rebuild(block);
	closeUp(block);
}

const BLOCKS = new Set(["p", "li", "h1", "h2", "h3", "h4", "td", "th"]);

/** Lets lines end where a phrase ends. See `lib/phrases.ts`. */
export function rehypePhrases({ locale }: { locale: string }) {
	const visit = (node: Node) => {
		if (isElement(node) && BLOCKS.has(nameOf(node))) {
			arrange(node, locale);
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	return visit;
}
