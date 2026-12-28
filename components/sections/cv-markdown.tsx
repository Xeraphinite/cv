import type { ReactNode } from "react";
import {
	MarkdownProvider,
	MarkdownSlot,
} from "@/components/ui/markdown-provider";
import { compileMarkdown } from "@/lib/compile-markdown";
import type { CVData } from "@/lib/types/cv";
import { detailsOf, splitLabel } from "./cv-content";

function renderDocument(source: string, locale: string) {
	const Content = compileMarkdown(source, locale);
	const tags = new Set(["a", "p", "ul", "ol", "li", "code", "pre", "InkEmoji"]);
	for (const [, name] of source.matchAll(/<([A-Z]\w*)\b/g)) tags.add(name);

	// These adapters run on the server. Only the tag and its rendered children
	// cross the server/client boundary, never a function or generated JS.
	const components = Object.fromEntries(
		[...tags].map((tag) => [
			tag,
			(props: { children?: ReactNode }) => (
				<MarkdownSlot {...props} tag={tag} />
			),
		]),
	);
	// React sends the map below as lists, so each document needs a key.
	return <Content key="document" components={components} />;
}

function cvTexts(data: CVData, full: boolean) {
	const sources = full
		? [
				...data.education.flatMap(({ highlights }) =>
					detailsOf(highlights).map(({ text }) => text),
				),
				...data.experience.flatMap(({ summary, highlights }) => [
					summary,
					...highlights.map((highlight) => splitLabel(highlight).text),
				]),
				...data.awards.map(({ description }) => description),
			]
		: [
				data.hero.bio,
				data.hero.description,
				...(data.news ?? []).map(
					(item) => item.summary || item.title || item.outlet,
				),
				...(data.projects ?? []).map(({ description }) => description),
				...[data.making, data.toolbox, data.trivia].flatMap((group) =>
					group ? [group.intro, ...group.items.map(({ text }) => text)] : [],
				),
			];
	return [...sources, ...data.publications.map(({ title }) => title)];
}

/** Renders `texts` on the server for every `MarkdownText` inside. */
export function MarkdownDocuments({
	texts,
	locale,
	children,
}: {
	texts: (string | undefined)[];
	/** Lines break by the meaning of the words in this language. */
	locale: string;
	children: ReactNode;
}) {
	const documents = new Map<string, ReactNode>();
	for (const text of texts) {
		if (text?.trim() && !documents.has(text))
			documents.set(text, renderDocument(text, locale));
	}
	return <MarkdownProvider documents={documents}>{children}</MarkdownProvider>;
}

export function CVMarkdown({
	data,
	locale,
	full = false,
	children,
}: {
	data: CVData;
	locale: string;
	full?: boolean;
	children: ReactNode;
}) {
	return (
		<MarkdownDocuments texts={cvTexts(data, full)} locale={locale}>
			{children}
		</MarkdownDocuments>
	);
}
