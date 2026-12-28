import type { Database } from "./board/store";

/** Where a visitor roughly is, as far as Cloudflare can tell. */
export interface Place {
	/** Two letters, as in ISO 3166. */
	country: string;
	/** In English, and empty when it is not known. */
	city: string;
}

export interface Here {
	/** Everybody with the page before them, and the visitor who asks. */
	online: number;
	/** The newest visitor besides the one who asks. */
	last?: Place & { at: number };
}

/** A page that is seen reports once a minute. One report may get lost. */
const HERE = 150_000;
const DAY = 86_400_000;
/** Stands for a visitor whose address has been forgotten. */
const FORGOTTEN = "-";

const table = `CREATE TABLE IF NOT EXISTS guests (
	who TEXT PRIMARY KEY,
	seen INTEGER NOT NULL,
	country TEXT NOT NULL,
	city TEXT NOT NULL
)`;

let ready: Promise<unknown> | undefined;

/**
 * Notes that `who` is here, unless there is no place because the visitor does
 * not want to be counted, and says who else is. After a day nothing is left of a
 * visit but the place and the time of the last one.
 */
export async function meetGuests(
	db: Database,
	who: string,
	place: Place | undefined,
	now = Date.now(),
): Promise<Here> {
	ready ??= db.batch([db.prepare(table)]).catch((error) => {
		ready = undefined;
		throw error;
	});
	await ready;
	if (place) {
		await db.batch([
			db
				.prepare(
					`INSERT INTO guests (who, seen, country, city) VALUES (?, ?, ?, ?)
					ON CONFLICT (who) DO UPDATE SET
						seen = excluded.seen, country = excluded.country, city = excluded.city`,
				)
				.bind(who, now, place.country, place.city),
			db
				.prepare(
					`DELETE FROM guests WHERE seen < ? AND seen <
						(SELECT MAX(seen) FROM guests WHERE who <> ?)`,
				)
				.bind(now - DAY, who),
			db
				.prepare("UPDATE OR REPLACE guests SET who = ? WHERE seen < ?")
				.bind(FORGOTTEN, now - DAY),
		]);
	}
	const [online, last] = await Promise.all([
		db
			.prepare(
				"SELECT COUNT(*) AS count FROM guests WHERE seen > ? AND who <> ?",
			)
			.bind(now - HERE, who)
			.first<{ count: number }>(),
		db
			.prepare(
				`SELECT seen AS at, country, city FROM guests
				WHERE who <> ? AND country <> '' ORDER BY seen DESC LIMIT 1`,
			)
			.bind(who)
			.first<Place & { at: number }>(),
	]);
	return { online: (online?.count ?? 0) + 1, last: last ?? undefined };
}
