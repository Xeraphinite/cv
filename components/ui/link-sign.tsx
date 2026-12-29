import type { ReactNode } from "react";
import { scholarFillIcon } from "@/components/sections/contact-icons";
import { Zundamon } from "@/components/sections/voice";
import { Icon, type IconifyIcon } from "@/components/ui/icon";
import { getEmailFromMailtoHref } from "@/lib/email-obfuscation";

/**
 * The Laboratory of Media Dynamics, after its own mark: an M of nodes in a brain
 * of circuits. The mark has 20 nodes, and at the size of a letter 12 can be told
 * apart.
 */
const labIcon: IconifyIcon = {
	width: 24,
	height: 24,
	body: '<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11.6V1.7"/><path d="M6.2 17 7.7 8.6 10.7 13M17.8 17 16.3 8.6 13.3 13" stroke-width="1.7"/><path d="M9.4 1.9 6 3.8M2.9 7.4 1.8 10.8M3.6 15.4 1.8 14M4.6 20 9.3 22.1M14.6 1.9 18 3.8M21.1 7.4 22.2 10.8M20.4 15.4 22.2 14M19.4 20 14.7 22.1"/></g><path fill="currentColor" fill-rule="evenodd" d="M12 11.5a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4Zm0 1.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z"/><g fill="currentColor"><circle cx="7.7" cy="8.6" r="1.9"/><circle cx="16.3" cy="8.6" r="1.9"/><circle cx="6.2" cy="17.2" r="2.3"/><circle cx="17.8" cy="17.2" r="2.3"/><circle cx="5.8" cy="3.9" r="1.4"/><circle cx="18.2" cy="3.9" r="1.4"/><circle cx="2.8" cy="7.4" r="1.5"/><circle cx="21.2" cy="7.4" r="1.5"/><circle cx="1.7" cy="13.8" r="1.4"/><circle cx="22.3" cy="13.8" r="1.4"/><circle cx="9.5" cy="22.2" r="1.4"/><circle cx="14.5" cy="22.2" r="1.4"/></g>',
};

const PAPER = "mingcute:paper-fill";
const signs: Record<string, string | IconifyIcon> = {
	"github.com": "mingcute:github-fill",
	"scholar.google.com": scholarFillIcon,
	"bsky.app": "mingcute:bluesky-social-fill",
	"www-lmd.ist.hokudai.ac.jp": labIcon,
	"openreview.net": PAPER,
	"www.sciencedirect.com": PAPER,
	"doi.org": PAPER,
	"www.w3.org": "simple-icons:w3c",
	"www.cloudflare.com": "simple-icons:cloudflare",
	"creativecommons.org": "simple-icons:creativecommons",
	"carto.com": "simple-icons:carto",
	"www.openstreetmap.org": "simple-icons:openstreetmap",
};

/** Says where a link in a text leads. Every one has a sign, like the names in Skills. */
export function LinkSign({ href }: { href: string }): ReactNode {
	if (getEmailFromMailtoHref(href))
		return <Icon icon="mingcute:mail-fill" aria-hidden="true" />;
	if (href.startsWith("/"))
		return <Icon icon="mingcute:document-2-fill" aria-hidden="true" />;
	const host = URL.canParse(href) ? new URL(href).hostname : "";
	if (host === "zunko.jp") return <Zundamon />;
	return (
		<Icon icon={signs[host] ?? "mingcute:world-2-fill"} aria-hidden="true" />
	);
}
