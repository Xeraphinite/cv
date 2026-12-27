"use client";

import dynamic from "next/dynamic";

// Both canvases are decorative overlays mounted after hydration.
export const PaperTexture = dynamic(
	() =>
		import(
			/* webpackExports: ["PaperTexture"] */ "@paper-design/shaders-react"
		).then((module) => module.PaperTexture),
	{ ssr: false },
);
