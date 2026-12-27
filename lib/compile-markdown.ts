import { evaluateSync } from "@mdx-js/mdx";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import rehypeKatex from "rehype-katex";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { inkEmoji } from "@/lib/emoji";

const emoji = new RegExp(Object.keys(inkEmoji).join("|"), "gu");

// Only trusted repository content, and only while prerendering. The Edge runtime
// cannot evaluate MDX.
export function compileMarkdown(source: string) {
	return evaluateSync(
		source
			.replace(/\r\n?/g, "\n")
			.replace(emoji, "<InkEmoji>$&</InkEmoji>")
			.trim(),
		{
			Fragment,
			jsx,
			jsxs,
			remarkPlugins: [remarkGfm, remarkBreaks, remarkMath],
			rehypePlugins: [rehypeKatex],
		},
	).default;
}
