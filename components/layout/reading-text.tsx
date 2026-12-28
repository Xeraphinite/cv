import type { ReactNode } from "react";
import { KEPT_IN_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";

/**
 * The sections of a page. This is what Safari shows in its Reader: it offers
 * the Reader for the one schema.org Article of a page, and takes the element
 * with the class `instapaper_body` as the text, wherever it began to look.
 */
export function ReadingText({ children }: { children: ReactNode }) {
	return (
		<article
			itemScope
			itemType="https://schema.org/Article"
			className="cv-sections-stack instapaper_body pt-4 lg:pb-4"
		>
			{children}
		</article>
	);
}

export function ReadingSection({
	id,
	children,
}: {
	id: string;
	children: ReactNode;
}) {
	return (
		<section id={id} className={cn("cv-section", KEPT_IN_READER)}>
			{children}
		</section>
	);
}

/** The entries of a section, one below the other. */
export function ItemsStack({ children }: { children: ReactNode }) {
	return <div className={cn("cv-items-stack", KEPT_IN_READER)}>{children}</div>;
}

/** Text for a copy and for the Reader, where the layout does not say it. */
export function Silent({
	className,
	children,
}: {
	className?: string;
	children: string;
}) {
	return (
		<span aria-hidden="true" className={cn("absolute text-[0px]", className)}>
			{children}
		</span>
	);
}
