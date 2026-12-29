"use client";

import { useEffect } from "react";

/** Longer than `cv-arrive` in globals.css takes for the last part. */
const ARRIVAL_MS = 900;

/**
 * The first page of a visit fades in part by part. The styles do that alone,
 * before any script. This ends it, because later pages have a change of their
 * own (`turning-page.tsx`).
 */
export function FirstArrival() {
	useEffect(() => {
		const timeout = window.setTimeout(() => {
			document.documentElement.dataset.arrived = "";
		}, ARRIVAL_MS);
		return () => window.clearTimeout(timeout);
	}, []);

	return null;
}
