import "server-only";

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

function binding(): Database | undefined {
	if (process.env.NODE_ENV === "development" && process.env.BOARD_DEV_DB) {
		return devDatabase(process.env.BOARD_DEV_DB);
	}
	const context = (
		globalThis as { [REQUEST_CONTEXT]?: { env?: { BOARD?: Database } } }
	)[REQUEST_CONTEXT];
	return context?.env?.BOARD;
}

/** The wall, or what is missing before it can open. */
export async function openBoard(request: Request) {
	const db = binding();
	const key = process.env.BOARD_KEY ?? "";
	const missing = [
		!db && "the database BOARD",
		!key && "BOARD_KEY",
		key && key.length < SHORTEST_KEY && "a longer BOARD_KEY",
	].filter(Boolean);
	if (!db || missing.length) {
		return { state: `missing ${missing.join(" and ")}` };
	}
	const address = request.headers.get("cf-connecting-ip") ?? "local";
	return {
		state: "open",
		db: await open(db),
		key,
		who: await whoIs(address, key),
	};
}
