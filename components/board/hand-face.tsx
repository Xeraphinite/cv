"use client";

import { useEffect } from "react";
import { addFaces } from "@/lib/add-faces";

/**
 * The hand of the message wall, which also writes the greetings. The list of its
 * slices is long and would hold up the text, so it comes after the page.
 */
export function HandFace() {
	useEffect(() => addFaces("/fonts/hand/hand.css"), []);

	return null;
}
