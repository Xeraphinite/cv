import { buildLlmsText, createLlmsTextResponse } from "@/lib/llms-txt";

// Written at build time from the same files as the pages.
export const dynamic = "force-static";

export async function GET() {
	return createLlmsTextResponse(await buildLlmsText());
}
