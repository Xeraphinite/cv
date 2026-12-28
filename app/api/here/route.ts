import { NextResponse } from "next/server";
import { openBoard, placeOfRequest } from "@/lib/board/server";
import { meetGuests } from "@/lib/guests";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const answer = (body: unknown, status = 200) =>
	NextResponse.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});

/**
 * An open page reports here once a minute and hears who else is around. It uses
 * the database of the message wall. Whoever asks not to be tracked is told, but
 * not written down.
 */
export async function POST(request: Request) {
	const { origin } = new URL(request.url);
	if (request.headers.get("origin") !== origin) return answer({}, 403);
	try {
		const { db, who } = await openBoard(request);
		if (!db) return answer({}, 503);
		const isPrivate =
			request.headers.get("sec-gpc") === "1" ||
			request.headers.get("dnt") === "1";
		return answer(
			await meetGuests(db, who, isPrivate ? undefined : placeOfRequest()),
		);
	} catch (error) {
		console.error("Guests:", error);
		return answer({}, 500);
	}
}
