import { NextResponse } from "next/server";
import { openBoard } from "@/lib/board/server";
import { decide, isOwner, list } from "@/lib/board/store";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const PAGE = 40;

function answer(body: unknown, status = 200) {
	return NextResponse.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});
}

/** The desk of the owner. Every request brings the key along. */
async function sitDown(request: Request) {
	const { db, key, who, state } = await openBoard(request);
	if (!db) return { refusal: answer({ error: state }, 503) };
	let given = "";
	try {
		// A header takes only Latin letters, and the key may be in any language.
		given = decodeURIComponent(
			(request.headers.get("authorization") ?? "").replace(/^Bearer /, ""),
		);
	} catch {
		// It is not the key.
	}
	const owner = given ? await isOwner(db, given, key, who) : "no";
	return owner === "yes"
		? { db }
		: { refusal: answer({ error: owner }, owner === "no" ? 401 : 429) };
}

export async function GET(request: Request) {
	const { db, refusal } = await sitDown(request);
	if (!db) return refusal;
	const [waiting, shown] = await Promise.all([
		list(db, "waiting", PAGE),
		list(db, "shown", PAGE),
	]);
	return answer({ waiting, shown });
}

export async function POST(request: Request) {
	const { db, refusal } = await sitDown(request);
	if (!db) return refusal;
	const { id, to } = (await request.json().catch(() => ({}))) as {
		id?: number;
		to?: "waiting" | "shown" | "removed";
	};
	if (
		!Number.isInteger(id) ||
		!to ||
		!["waiting", "shown", "removed"].includes(to)
	) {
		return answer({ error: "content" }, 400);
	}
	await decide(db, id as number, to);
	return answer({});
}
