import type { Draft, Post } from "./post";

/** The part of a Cloudflare D1 database that the wall uses. */
export interface Database {
	prepare(sql: string): Statement;
	batch(statements: Statement[]): Promise<unknown>;
}

interface Statement {
	bind(...values: (string | number)[]): Statement;
	all<T>(): Promise<{ results: T[] }>;
	first<T>(): Promise<T | null>;
	run(): Promise<{ meta: { changes?: number } }>;
}

/** A new post waits until the owner has seen it. */
export type State = "waiting" | "shown";

interface Row {
	id: number;
	at: number;
	kind: Post["kind"];
	name: string;
	/** The text of a note, or the drawing of a sticker as JSON. */
	body: string;
	state: State;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** For one address in an hour. A family or a lab may share one. */
const MAX_POSTS = 6;
const MAX_WRONG_KEYS = 10;
/** Beyond this somebody is only filling the box. */
const MAX_WAITING = 300;

const tables = [
	`CREATE TABLE IF NOT EXISTS posts (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		at INTEGER NOT NULL,
		kind TEXT NOT NULL,
		name TEXT NOT NULL,
		body TEXT NOT NULL,
		state TEXT NOT NULL
	)`,
	"CREATE INDEX IF NOT EXISTS posts_by_state ON posts (state, id)",
	`CREATE TABLE IF NOT EXISTS tries (
		at INTEGER NOT NULL,
		who TEXT NOT NULL,
		what TEXT NOT NULL
	)`,
	"CREATE INDEX IF NOT EXISTS tries_by_time ON tries (at)",
];

let ready: Promise<unknown> | undefined;
let swept = 0;

/** The database, with its tables made on first use and old tries swept out. */
export async function open(db: Database, now = Date.now()) {
	ready ??= db.batch(tables.map((sql) => db.prepare(sql))).catch((error) => {
		ready = undefined;
		throw error;
	});
	await ready;
	if (now - swept > HOUR) {
		swept = now;
		await db
			.prepare("DELETE FROM tries WHERE at < ?")
			.bind(now - DAY)
			.run();
	}
	return db;
}

const asPost = ({ id, at, kind, name, body }: Row): Post => ({
	id,
	at,
	kind,
	name,
	text: kind === "note" ? body : "",
	items: kind === "sticker" ? JSON.parse(body) : [],
});

/** The newest first, starting below `before`. */
export async function list(
	db: Database,
	state: State,
	count: number,
	before = Number.MAX_SAFE_INTEGER,
) {
	const { results } = await db
		.prepare(
			"SELECT * FROM posts WHERE state = ? AND id < ? ORDER BY id DESC LIMIT ?",
		)
		.bind(state, before, count + 1)
		.all<Row>();
	return {
		posts: results.slice(0, count).map(asPost),
		more: results.length > count,
	};
}

/** Notes one try and says whether the address has had too many in an hour. */
async function isTooMany(
	db: Database,
	who: string,
	what: string,
	most: number,
	now: number,
) {
	const tries = await db
		.prepare(
			"SELECT COUNT(*) AS count FROM tries WHERE at > ? AND who = ? AND what = ?",
		)
		.bind(now - HOUR, who, what)
		.first<{ count: number }>();
	return (tries?.count ?? 0) >= most;
}

const note = (db: Database, who: string, what: string, now: number) =>
	db
		.prepare("INSERT INTO tries (at, who, what) VALUES (?, ?, ?)")
		.bind(now, who, what)
		.run();

export async function add(
	db: Database,
	draft: Draft,
	who: string,
	now = Date.now(),
): Promise<"added" | "too many" | "full"> {
	if (await isTooMany(db, who, "post", MAX_POSTS, now)) return "too many";
	const waiting = await db
		.prepare("SELECT COUNT(*) AS count FROM posts WHERE state = 'waiting'")
		.first<{ count: number }>();
	if ((waiting?.count ?? 0) >= MAX_WAITING) return "full";
	await note(db, who, "post", now);
	await db
		.prepare(
			"INSERT INTO posts (at, kind, name, body, state) VALUES (?, ?, ?, ?, 'waiting')",
		)
		.bind(
			now,
			draft.kind,
			draft.name,
			draft.kind === "note" ? draft.text : JSON.stringify(draft.items),
		)
		.run();
	return "added";
}

/** What the owner decides. A removed post is gone for good. */
export async function decide(
	db: Database,
	id: number,
	to: State | "removed",
): Promise<void> {
	await (
		to === "removed"
			? db.prepare("DELETE FROM posts WHERE id = ?").bind(id)
			: db.prepare("UPDATE posts SET state = ? WHERE id = ?").bind(to, id)
	).run();
}

const sha = async (text: string) =>
	Array.from(
		new Uint8Array(
			await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
		),
		(byte) => byte.toString(16).padStart(2, "0"),
	).join("");

/** A stand-in for an address, which nobody can turn back without the key. */
export async function whoIs(address: string, key: string) {
	return (await sha(`${key} ${address}`)).slice(0, 24);
}

/** Compares hashes, so that the time it takes says nothing about the key. */
export async function isOwner(
	db: Database,
	given: string,
	key: string,
	who: string,
	now = Date.now(),
): Promise<"yes" | "no" | "too many"> {
	if (await isTooMany(db, who, "key", MAX_WRONG_KEYS, now)) return "too many";
	if ((await sha(given)) === (await sha(key))) return "yes";
	await note(db, who, "key", now);
	return "no";
}
