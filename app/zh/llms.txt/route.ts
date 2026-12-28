import { buildLlmsText, createLlmsTextResponse } from "@/lib/llms-txt";

// One file for each language: Cloudflare Pages refuses a static `[locale]/llms.txt`.
export const dynamic = "force-static";

export async function GET() {
	return createLlmsTextResponse(await buildLlmsText("zh"));
}
