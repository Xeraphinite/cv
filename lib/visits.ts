import "server-only";

const ENDPOINT = "https://api.cloudflare.com/client/v4/graphql";
const HOST = "keyzh.pages.dev";
/** Cloudflare Web Analytics was switched on that day. */
const COUNTED_SINCE = Date.UTC(2026, 11, 27);
const DAY = 86_400_000;
const FRESH_FOR = 3_600_000;

export interface Visits {
	visits: number;
	countries: number;
	/** Their codes, such as "JP". */
	places: string[];
	/** The first counted day. Cloudflare forgets days older than its limit. */
	since: string;
}

interface Group {
	sum: { visits: number };
	dimensions: { countryName: string };
}

interface Limits {
	settings: {
		/** Both in seconds. */
		rumPageloadEventsAdaptiveGroups: {
			maxDuration: number;
			notOlderThan: number;
		};
	};
}

let latest: { at: number; value: Visits } | undefined;

/** Asks for some fields of the account that has the site. */
async function ask<T>(fields: string): Promise<T> {
	const response = await fetch(process.env.CF_ANALYTICS_ENDPOINT ?? ENDPOINT, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${process.env.CF_ANALYTICS_TOKEN}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			query: `query ($account: string!) {
				viewer { accounts(filter: { accountTag: $account }) { ${fields} } }
			}`,
			variables: { account: process.env.CF_ACCOUNT_ID },
		}),
		cache: "no-store",
		signal: AbortSignal.timeout(6_000),
	});
	const { data, errors } = (await response.json()) as {
		data?: { viewer: { accounts: T[] } } | null;
		errors?: { message: string }[] | null;
	};
	const account = data?.viewer.accounts[0];
	if (!account) {
		throw new Error(errors?.[0]?.message ?? `Cloudflare: ${response.status}`);
	}
	return account;
}

/** Counts the visits of people since the first day that Cloudflare still knows. */
async function count(now: number): Promise<Visits> {
	const { settings } = await ask<Limits>(
		"settings { rumPageloadEventsAdaptiveGroups { maxDuration notOlderThan } }",
	);
	const limits = settings.rumPageloadEventsAdaptiveGroups;

	// Whole days, so that no visit is counted in two spans.
	const oldest = Math.ceil((now - limits.notOlderThan * 1000) / DAY) * DAY;
	const since = Math.max(COUNTED_SINCE, oldest);
	const span = Math.max(1, Math.floor((limits.maxDuration * 1000) / DAY)) * DAY;
	const spans: string[] = [];
	for (let start = since; start < now; start += span) {
		const from = new Date(start).toISOString();
		const to = new Date(Math.min(start + span, now)).toISOString();
		spans.push(`s${spans.length}: rumPageloadEventsAdaptiveGroups(
			limit: 300
			filter: { requestHost: "${HOST}", bot: 0, datetime_geq: "${from}", datetime_lt: "${to}" }
		) { sum { visits } dimensions { countryName } }`);
	}
	const groups = Object.values(
		await ask<Record<string, Group[]>>(spans.join("\n")),
	)
		.flat()
		.filter((group) => group.sum.visits > 0);

	const places = new Set(
		groups.map((group) => group.dimensions.countryName).filter(Boolean),
	);

	return {
		visits: groups.reduce((total, group) => total + group.sum.visits, 0),
		countries: places.size,
		places: [...places],
		since: new Date(since).toISOString().slice(0, 10),
	};
}

/**
 * Nothing without the read-only token, and the last known count on trouble.
 * `state` says which, without the IDs that an error may quote.
 */
export async function getVisits(): Promise<{
	visits: Visits | null;
	state: string;
}> {
	const missing = ["CF_ANALYTICS_TOKEN", "CF_ACCOUNT_ID"].filter(
		(name) => !process.env[name],
	);
	if (missing.length) {
		return { visits: null, state: `missing ${missing.join(" and ")}` };
	}
	let state = "counted";
	const now = Date.now();
	if (!latest || now - latest.at > FRESH_FOR) {
		try {
			latest = { at: now, value: await count(now) };
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			console.error("Visits:", reason);
			state = reason
				.replace(/[0-9a-f-]{16,}/gi, "…")
				.replace(/[^\x20-\x7e]/g, "")
				.slice(0, 160);
		}
	}
	return { visits: latest?.value ?? null, state };
}
