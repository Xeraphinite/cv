import { Children, type ReactNode } from "react";

/** Letters count one, Chinese and Japanese characters two. */
const widthOf = (text: string) =>
	[...text].reduce((sum, char) => sum + (char > "\u2e80" ? 2 : 1), 0);

/**
 * A name in a sentence behind its sign. A short one stays whole. A longer one
 * may break where it usually does, so that it leaves no gap in the line before
 * it, but the sign never stands alone at the end of a line.
 */
export function HeldSign({
	sign,
	children,
	whole = 26,
}: {
	sign: ReactNode;
	children: ReactNode;
	/** Up to this width a name stays whole. */
	whole?: number;
}) {
	const [first, ...others] = Children.toArray(children);
	const text = [first, ...others].filter((part) => typeof part === "string");
	const [, head, rest] =
		typeof first === "string" && widthOf(text.join("")) > whole
			? (/^(\S+)([\s\S]*)$/.exec(first) ?? [])
			: [];

	if (!head) {
		return (
			<span className="whitespace-nowrap">
				{sign}
				{children}
			</span>
		);
	}
	return (
		<>
			<span className="whitespace-nowrap">
				{sign}
				{head}
			</span>
			{rest}
			{others}
		</>
	);
}
