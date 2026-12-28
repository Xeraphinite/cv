import type { Database } from "./board/store";

export interface Visits {
	visits: number;
	countries: number;
	/** Their codes, such as "JP". */
	places: string[];
	/** The first counted day. Cloudflare forgets days older than its limit. */
	since: string;
}

interface Kept {
	at: number;
	value: Visits;
}

const FRESH_FOR = 3_600_000;
/** After trouble it is asked again sooner. */
const AGAIN_IN = 300_000;

const table = `CREATE TABLE IF NOT EXISTS visits (
	id INTEGER PRIMARY KEY,
	at INTEGER NOT NULL,
	value TEXT NOT NULL
)`;

async function recall(db: Database): Promise<Kept | undefined> {
	const row = await db
		.prepare("SELECT at, value FROM visits WHERE id = 1")
		.first<{ at: number; value: string }>();
	return row ? { at: row.at, value: JSON.parse(row.value) } : undefined;
}

const keep = (db: Database, { at, value }: Kept) =>
	db
		.prepare(
			`INSERT INTO visits (id, at, value) VALUES (1, ?, ?)
			ON CONFLICT (id) DO UPDATE SET at = excluded.at, value = excluded.value`,
		)
		.bind(at, JSON.stringify(value))
		.run();

/** Visits since the same day cannot become fewer. Then a part was missing. */
function merge(known: Visits | undefined, next: Visits): Visits {
	if (known?.since !== next.since) return next;
	const places = [...new Set([...known.places, ...next.places])];
	return {
		...next,
		visits: Math.max(known.visits, next.visits),
		countries: places.length,
		places,
	};
}

/**
 * Remembers the number of visits. Cloudflare sometimes answers with nothing, or
 * not at all, and every one of its servers has its own memory. So the last good
 * number stays in the database, where all of them find it. It works without a
 * database too, but then each server starts from nothing.
 */
export function createVisitKeeper() {
	let latest: Kept | undefined;
	let askAt = 0;

	return async (
		count: () => Promise<Visits>,
		db?: Database,
		now = Date.now(),
	): Promise<{ visits: Visits | null; state: string }> => {
		if (latest && now < askAt) {
			return { visits: latest.value, state: "remembered" };
		}
		if (db) {
			try {
				await db.batch([db.prepare(table)]);
				const kept = await recall(db);
				if (kept && (!latest || kept.at >= latest.at)) latest = kept;
			} catch (error) {
				console.error("Visits in the database:", error);
			}
			if (latest && now - latest.at < FRESH_FOR) {
				askAt = latest.at + FRESH_FOR;
				return { visits: latest.value, state: "remembered" };
			}
		}
		try {
			const next = await count();
			if (!next.visits) throw new Error("an empty answer");
			latest = { at: now, value: merge(latest?.value, next) };
			askAt = now + FRESH_FOR;
		} catch (error) {
			askAt = now + AGAIN_IN;
			const reason = error instanceof Error ? error.message : String(error);
			console.error("Visits:", reason);
			return { visits: latest?.value ?? null, state: reason };
		}
		if (db) {
			await keep(db, latest).catch((error) =>
				console.error("Visits in the database:", error),
			);
		}
		return { visits: latest.value, state: "counted" };
	};
}
