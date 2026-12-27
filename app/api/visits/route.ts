import { NextResponse } from "next/server";
import { getVisits } from "@/lib/visits";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET() {
	return NextResponse.json(await getVisits(), {
		headers: { "Cache-Control": "public, max-age=600, s-maxage=3600" },
	});
}
