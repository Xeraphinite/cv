"use client";

import { useMDXComponents } from "@mdx-js/react";
import {
	createContext,
	createElement,
	type ElementType,
	type ReactNode,
	useContext,
} from "react";

const Documents = createContext<Map<string, ReactNode>>(new Map());

export function MarkdownProvider({
	documents,
	children,
}: {
	documents: Map<string, ReactNode>;
	children: ReactNode;
}) {
	return <Documents.Provider value={documents}>{children}</Documents.Provider>;
}

export const useMarkdownDocuments = () => useContext(Documents);

// Resolve overrides inside the original client context. In particular, Toy
// and Skill must still see the stage of the paragraph that contains them.
export function MarkdownSlot({
	tag,
	...props
}: {
	tag: string;
	children?: ReactNode;
}) {
	const components = useMDXComponents();
	const Component = components[tag] as ElementType | undefined;
	if (!Component) throw new Error(`Missing MDX component: ${tag}`);
	return createElement(Component, props);
}
