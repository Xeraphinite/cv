import "server-only";

import type { Place } from "@/lib/guests";
import { type Database, open, whoIs } from "./store";

/** Short enough to type, too long to guess ten times an hour. */
const SHORTEST_KEY = 8;

/** Where next-on-pages keeps the bindings of a Cloudflare Pages project. */
const REQUEST_CONTEXT = Symbol.for("__cloudflare-request-context__");

/** `pnpm dev` runs the same SQL on a file (scripts/board-db.mjs). */
function devDatabase(url: string): Database {
	const ask = async (sql: string, values: (string | number)[]) => {
		const response = await fetch(url, {
			method: "POST",
			body: JSON.stringify({ sql, values }),
			cache: "no-store",
		});
		if (!response.ok) throw new Error(await response.text());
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
		prepare,
		batch: async (statements) => {
			for (const statement of statements) await statement.run();
		},
	};
}

interface RequestContext {
	env?: Record<string, unknown>;
	/** What Cloudflare knows of the request. */
	cf?: { country?: string; city?: string };
}

const requestContext = () =>
	(globalThis as { [REQUEST_CONTEXT]?: RequestContext })[REQUEST_CONTEXT];

/** The bindings, the secrets and the variables of the Pages project. */
const projectEnv = () => requestContext()?.env ?? {};

/** Where the visitor roughly is, from the address. */
export function placeOfRequest(): Place {
	const { country = "", city = "" } = requestContext()?.cf ?? {};
	return { country, city };
}

const isDatabase = (thing: unknown): thing is Database =>
	typeof (thing as Database | undefined)?.prepare === "function";

/** The database of the wall. A project with only one may call it anything. */
export function database(): Database | undefined {
	if (process.env.NODE_ENV === "development" && process.env.BOARD_DEV_DB) {
		return devDatabase(process.env.BOARD_DEV_DB);
	}
	const env = projectEnv();
	if (isDatabase(env.BOARD)) return env.BOARD;
	const databases = Object.values(env).filter(isDatabase);
	return databases.length === 1 ? databases[0] : undefined;
}

/** The owner types the name by hand, so small letters, a space or a dash in it
    do no harm. */
function findKey() {
	const env = { BOARD_KEY: process.env.BOARD_KEY, ...projectEnv() };
	const found = Object.entries(env).find(
		([name, value]) =>
			typeof value === "string" &&
			value &&
			name.replace(/[^a-z]/gi, "").toUpperCase() === "BOARDKEY",
	);
	return (found?.[1] as string | undefined) ?? "";
}

/** What the project has instead: the names that speak of the board, with their
    kinds. Never a value, and never another name. */
function whatThereIs() {
	const near = Object.entries(projectEnv())
		.filter(([name]) => /board/i.test(name))
		.map(
			([name, value]) =>
				`${name} is ${isDatabase(value) ? "a database" : typeof value === "string" ? "a text" : "something else"}`,
		);
	return `(${near.join(", ") || "nothing is called board"})`;
}

/** The wall, or what is missing before it can open. */
export async function openBoard(request: Request) {
	const db = database();
	const key = findKey();
	const missing = [
		!db && "the database BOARD",
		!key && "BOARD_KEY",
		key && key.length < SHORTEST_KEY && "a longer BOARD_KEY",
	].filter(Boolean);
	if (!db || missing.length) {
		return { state: `missing ${missing.join(" and ")} ${whatThereIs()}` };
	}
	const address = request.headers.get("cf-connecting-ip") ?? "local";
	return {
		state: "open",
		db: await open(db),
		key,
		who: await whoIs(address, key),
	};
}
