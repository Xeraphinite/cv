"use client";

import { useEffect } from "react";
import { showSiteIcon } from "@/lib/site-icon";

/** The keycap in the tab sleeps while another tab is open. */
export function SiteIcon() {
	useEffect(() => {
		const update = () => showSiteIcon(document.hidden ? "asleep" : "awake");
		document.addEventListener("visibilitychange", update);
		return () => document.removeEventListener("visibilitychange", update);
	}, []);

	return null;
}
