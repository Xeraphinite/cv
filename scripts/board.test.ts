import assert from "node:assert/strict";
import { after, test } from "node:test";
import { packPoints, readDraft, unpackPoints } from "../lib/board/post";
import {
	add,
	type Database,
	decide,
	isOwner,
	list,
	open,
	whoIs,
} from "../lib/board/store";
import { meetGuests } from "../lib/guests";
import { serveBoard } from "./board-db.mjs";

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 28);

/** The same SQL as on D1, on a database in memory. */
async function database(): Promise<Database & { close: () => void }> {
	const { url, close } = await serveBoard(":memory:");
	const ask = async (sql: string, values: (string | number)[]) => {
		const response = await fetch(url, {
			method: "POST",
			body: JSON.stringify({ sql, values }),
		});
		assert.equal(response.status, 200, `${sql} ${values}`);
		return response.json();
	};
	const prepare = (
		sql: string,
		values: (string | number)[] = [],
	): ReturnType<Database["prepare"]> => ({
		bind: (...next) => prepare(sql, next),
		all: () => ask(sql, values),
		first: async () => (await ask(sql, values)).results[0] ?? null,
		run: () => ask(sql, values),
	});
	return {
		close,
		prepare,
		batch: async (all) => {
			for (const statement of all) await statement.run();
		},
	};
}

const note = (text: string, name = "") => ({ kind: "note", text, name });

// The tables are made once in the life of the server, so all tests share one.
const shared = database();
after(async () => (await shared).close());

test("the wall takes only what it can show", () => {
	const points = packPoints([
		[-50, 20, 0],
		[1050, 999.6, 1],
	]);
	assert.deepEqual(unpackPoints(points), [
		[-50, 20, 0],
		[1050, 1000, 1],
	]);
	const line = { pen: 1, color: 2, points };
	const stamp = { stamp: "cat", color: 0, x: 500, y: 500, size: 300, turn: 9 };
	const sticker = (...items: unknown[]) =>
		readDraft({ kind: "sticker", name: "", items });

	assert.deepEqual(readDraft(note("  你好！\r\n\r\n\r\n再见 ", " Key\n")), {
		kind: "note",
		name: "Key",
		text: "你好！\n\n再见",
		items: [],
	});
	// A turned-around text, and accents piled up.
	assert.equal(readDraft(note("a\u202eb\u0000c"))?.text, "abc");
	assert.equal(readDraft(note(`e${"\u0337".repeat(40)}`))?.text.length, 4);
	// The joiner of a family stays.
	assert.equal(readDraft(note("👩‍👧"))?.text, "👩‍👧");

	assert.deepEqual(sticker({ ...line, evil: "<script>" }, stamp)?.items, [
		line,
		stamp,
	]);
	// A colour of one's own.
	const own = { ...line, color: "#a1b2c3" };
	assert.deepEqual(sticker(own, { ...stamp, color: "#000000" })?.items, [
		own,
		{ ...stamp, color: "#000000" },
	]);
	for (const bad of [
		undefined,
		"note",
		note(""),
		note("字".repeat(281)),
		note("hi", "n".repeat(25)),
		{ kind: "page", text: "hi" },
		{ kind: "sticker", items: [] },
		{ kind: "sticker", items: Array(601).fill(line) },
	]) {
		assert.equal(readDraft(bad), undefined, JSON.stringify(bad)?.slice(0, 60));
	}
	for (const bad of [
		{ ...line, points: "" },
		{ ...line, points: `${points}0` },
		{ ...line, points: "<a> " },
		{ ...line, points: "_____" },
		{ ...line, points: [1, 2, 3, 4, 5] },
		{ ...line, color: 99 },
		{ ...line, color: "#fff" },
		{ ...line, color: "#GGGGGG" },
		{ ...line, color: "red" },
		{ ...line, color: "#a1b2c3;x" },
		{ ...line, color: ["#a1b2c3"] },
		{ ...line, pen: -1 },
		{ ...stamp, stamp: "../cat" },
		{ ...stamp, size: 1e9 },
		{ ...stamp, turn: null },
		null,
	]) {
		assert.equal(sticker(bad), undefined, JSON.stringify(bad));
	}
});

test("a post waits for the owner, and one address cannot fill the wall", async () => {
	const db = await shared;
	await open(db, NOW);
	const post = (text: string, who: string, at = NOW) =>
		add(db, readDraft(note(text)) ?? assert.fail(), who, at);

	for (let i = 0; i < 6; i++) assert.equal(await post(`${i}`, "a"), "added");
	assert.equal(await post("7", "a"), "too many");
	assert.equal(await post("7", "b"), "added");
	assert.equal(await post("8", "a", NOW + 2 * HOUR), "added");

	assert.deepEqual(await list(db, "shown", 12), { posts: [], more: false });
	const waiting = await list(db, "waiting", 5);
	assert.equal(waiting.more, true);
	assert.deepEqual(
		waiting.posts.map(({ text }) => text),
		["8", "7", "5", "4", "3"],
	);

	const [first, second] = waiting.posts;
	await decide(db, first.id, "shown");
	await decide(db, second.id, "removed");
	assert.deepEqual(
		(await list(db, "shown", 12)).posts.map(({ text }) => text),
		["8"],
	);
	const rest = await list(db, "waiting", 5, waiting.posts[4].id);
	assert.deepEqual(
		rest.posts.map(({ text }) => text),
		["2", "1", "0"],
	);
	assert.equal(rest.more, false);
});

test("the desk opens only with the key, and guessing ends soon", async () => {
	const db = await shared;
	await open(db, NOW);
	const key = "一句很长的口令";
	const who = await whoIs("192.0.2.1", key);
	assert.match(who, /^[0-9a-f]{24}$/);
	assert.notEqual(who, await whoIs("192.0.2.1", "another"));

	assert.equal(await isOwner(db, key, key, who, NOW), "yes");
	for (let i = 0; i < 10; i++)
		assert.equal(await isOwner(db, `${i}`, key, who, NOW), "no");
	assert.equal(await isOwner(db, key, key, who, NOW), "too many");
	assert.equal(await isOwner(db, key, key, who, NOW + 2 * HOUR), "yes");

	// Traces of an address go after a day.
	await open(db, NOW + 30 * HOUR);
	const left = await db
		.prepare("SELECT COUNT(*) AS count FROM tries")
		.first<{ count: number }>();
	assert.equal(left?.count, 0);
});

test("the footer knows who is here, and forgets them after a day", async () => {
	const db = await open(await shared, NOW);
	const sapporo = { country: "JP", city: "Sapporo" };
	assert.deepEqual(await meetGuests(db, "a", sapporo, NOW), {
		online: 1,
		last: undefined,
	});
	assert.deepEqual(
		await meetGuests(db, "b", { country: "CN", city: "" }, NOW + 1000),
		{ online: 2, last: { ...sapporo, at: NOW } },
	);
	// Who does not want to be counted hears of the others and leaves no trace.
	assert.equal((await meetGuests(db, "c", undefined, NOW + 2000)).online, 3);
	assert.equal(
		(await meetGuests(db, "a", sapporo, NOW + 3000)).last?.country,
		"CN",
	);
	// The page of `b` is closed.
	assert.equal((await meetGuests(db, "a", sapporo, NOW + HOUR)).online, 1);
	// Two days later only the place and the time of the last visit are left.
	const later = NOW + 48 * HOUR;
	assert.deepEqual(await meetGuests(db, "d", sapporo, later), {
		online: 1,
		last: { ...sapporo, at: NOW + HOUR },
	});
	const { results } = await db
		.prepare("SELECT who FROM guests ORDER BY seen")
		.all<{ who: string }>();
	assert.deepEqual(
		results.map(({ who }) => who),
		["-", "d"],
	);
});
