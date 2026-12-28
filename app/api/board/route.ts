import { NextResponse } from "next/server";
import { MAX_DRAWING, readDraft } from "@/lib/board/post";
import { openBoard } from "@/lib/board/server";
import { add, list } from "@/lib/board/store";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const PAGE = 12;

function answer(body: unknown, status = 200, headers?: HeadersInit) {
	return NextResponse.json(body, {
		status,
		headers: { "Cache-Control": "no-store", ...headers },
	});
}

/** What the owner has let onto the wall, the newest first. */
export async function GET(request: Request) {
	try {
		const { db, state } = await openBoard(request);
		// Without its database the page shows no wall at all.
		if (!db) return answer({ open: false }, 200, { "X-Board": state });
		const before = Number(new URL(request.url).searchParams.get("before"));
		const page = await list(db, "shown", PAGE, before > 0 ? before : undefined);
		return answer({ open: true, ...page }, 200, {
			"Cache-Control": "public, max-age=60",
			"X-Board": state,
		});
	} catch (error) {
		console.error("Board:", error);
		return answer({ open: false }, 200, { "X-Board": "failed" });
	}
}

/** Takes a note or a sticker, which waits for the owner. */
export async function POST(request: Request) {
	const { origin } = new URL(request.url);
	if (request.headers.get("origin") !== origin) {
		return answer({ error: "origin" }, 403);
	}
	const body = await request.text();
	if (body.length > MAX_DRAWING + 1000) return answer({ error: "size" }, 413);
	let sent: unknown;
	try {
		sent = JSON.parse(body);
	} catch {
		return answer({ error: "content" }, 400);
	}
	const draft = readDraft(sent);
	if (!draft) return answer({ error: "content" }, 400);
	// Nobody sees this field, so only a machine fills it in.
	if ((sent as { website?: string }).website) return answer({}, 201);

	try {
		const { db, who } = await openBoard(request);
		if (!db) return answer({ error: "closed" }, 503);
		const outcome = await add(db, draft, who);
		return outcome === "added"
			? answer({}, 201)
			: answer({ error: outcome }, outcome === "full" ? 503 : 429);
	} catch (error) {
		console.error("Board:", error);
		return answer({ error: "failed" }, 500);
	}
}
