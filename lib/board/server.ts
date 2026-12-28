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

/** The bindings, the secrets and the variables of the Pages project. */
function projectEnv(): Record<string, unknown> {
	return (
		(globalThis as { [REQUEST_CONTEXT]?: { env?: Record<string, unknown> } })[
			REQUEST_CONTEXT
		]?.env ?? {}
	);
}

function binding(): Database | undefined {
	if (process.env.NODE_ENV === "development" && process.env.BOARD_DEV_DB) {
		return devDatabase(process.env.BOARD_DEV_DB);
	}
	return projectEnv().BOARD as Database | undefined;
}

/** The owner types the name by hand, so small letters, a space or a dash in it
    do no harm. */
function findKey() {
	const env = projectEnv();
	const name = Object.keys(env).find(
		(name) =>
			typeof env[name] === "string" &&
			name.replace(/[^a-z]/gi, "").toUpperCase() === "BOARDKEY",
	);
	return process.env.BOARD_KEY || (name ? (env[name] as string) : "");
}

/** What the project has instead: names that speak of the board, and how many
    texts there are. Never a value, and never another name. */
function whatThereIs() {
	const env = projectEnv();
	const names = Object.keys(env);
	const near = names.filter((name) => /board/i.test(name));
	const texts = names.filter((name) => typeof env[name] === "string");
	return `(found ${near.join(", ") || "no board"}; ${texts.length} texts)`;
}

/** The wall, or what is missing before it can open. */
export async function openBoard(request: Request) {
	const db = binding();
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
