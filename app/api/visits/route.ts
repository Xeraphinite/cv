import { NextResponse } from "next/server";
import { getVisits } from "@/lib/visits";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET() {
	const { visits, state } = await getVisits();
	return NextResponse.json(visits, {
		headers: {
			"Cache-Control": !visits
				? "no-store"
				: state === "counted" || state === "remembered"
					? "public, max-age=600, s-maxage=3600"
					: "public, max-age=60",
			"X-Visits": state,
		},
	});
}
