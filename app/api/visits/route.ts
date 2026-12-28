import { NextResponse } from "next/server";
import { getVisits } from "@/lib/visits";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET() {
	const { visits, state } = await getVisits();
	return NextResponse.json(visits, {
		headers: {
			"Cache-Control": visits
				? "public, max-age=600, s-maxage=3600"
				: "no-store",
			"X-Visits": state,
		},
	});
}
