import assert from "node:assert/strict";
import { test } from "node:test";
import type { Database } from "../lib/board/store";
import { createVisitKeeper, type Visits } from "../lib/visit-keeper";
import { serveBoard } from "./board-db.mjs";

const NOW = Date.UTC(2026, 11, 28);
const HOUR = 3_600_000;

const answer = (visits: number, places: string[]): Visits => ({
	visits,
	countries: places.length,
	places,
	since: "2026-12-27",
});

/** The same SQL as on D1, on a database in memory. */
async function open(): Promise<{ db: Database; close: () => void }> {
	const { url, close } = await serveBoard(":memory:");
	const ask = async (sql: string, values: (string | number)[]) => {
		const response = await fetch(url, {
			method: "POST",
			body: JSON.stringify({ sql, values }),
		});
		assert.equal(response.status, 200, sql);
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
	const batch: Database["batch"] = async (statements) => {
		for (const statement of statements) await statement.run();
	};
	return { db: { prepare, batch }, close };
}

test("an empty answer does not hide the visits", async (t) => {
	t.mock.method(console, "error", () => {});
	const { db, close } = await open();
	try {
		const first = createVisitKeeper();
		const good = await first(async () => answer(48, ["JP"]), db, NOW);
		assert.deepEqual([good.visits?.visits, good.state], [48, "counted"]);

		// Another server knows it without asking Cloudflare.
		const second = createVisitKeeper();
		const never = async () => assert.fail("asked too early");
		const shared = await second(never, db, NOW + 60_000);
		assert.deepEqual([shared.visits?.visits, shared.state], [48, "remembered"]);

		// Later Cloudflare answers with nothing, and then not at all.
		const third = createVisitKeeper();
		const empty = await third(async () => answer(0, []), db, NOW + 2 * HOUR);
		assert.equal(empty.visits?.visits, 48);
		assert.equal(empty.state, "an empty answer");
		const down = await createVisitKeeper()(
			async () => {
				throw new Error("down");
			},
			db,
			NOW + 2 * HOUR,
		);
		assert.deepEqual([down.visits?.visits, down.state], [48, "down"]);

		// Five minutes later the same server asks again. A lower number is a part.
		await third(never, db, NOW + 2 * HOUR + 60_000);
		const part = await third(
			async () => answer(20, ["CN"]),
			db,
			NOW + 2 * HOUR + 400_000,
		);
		assert.deepEqual(part.visits, answer(48, ["JP", "CN"]));
	} finally {
		close();
	}
});

test("without a database an empty answer shows nothing and is asked again", async (t) => {
	t.mock.method(console, "error", () => {});
	const remember = createVisitKeeper();
	const empty = await remember(async () => answer(0, []), undefined, NOW);
	assert.equal(empty.visits, null);
	const good = await remember(
		async () => answer(3, ["JP"]),
		undefined,
		NOW + 1000,
	);
	assert.equal(good.visits?.visits, 3);
});
