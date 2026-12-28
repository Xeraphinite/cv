"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useId, useState, useSyncExternalStore } from "react";
import { LEFT_OUT_OF_READER } from "@/lib/reader";

// Matches the margin breakpoint in app/globals.css.
const MARGIN_QUERY = "(min-width: 87.5rem)";

function subscribeToMargin(notify: () => void) {
	const query = window.matchMedia(MARGIN_QUERY);
	query.addEventListener("change", notify);
	return () => query.removeEventListener("change", notify);
}

const hasMargin = () => window.matchMedia(MARGIN_QUERY).matches;

/**
 * A numbered note for About MDX: `phrase<SideNote n="1">…</SideNote>`.
 * It sits in the page margin when there is one, and opens under its line otherwise.
 * It is kept out of Safari's Reader, where it would cut the sentence.
 */
export function SideNote({ children, n }: { children: ReactNode; n: string }) {
	const t = useTranslations();
	const id = useId();
	const inMargin = useSyncExternalStore(
		subscribeToMargin,
		hasMargin,
		() => false,
	);
	const [isOpen, setIsOpen] = useState(false);
	const [isLit, setIsLit] = useState(false);
	const light = {
		onPointerEnter: () => setIsLit(true),
		onPointerLeave: () => setIsLit(false),
	};

	return (
		<>
			{/* A joiner and inline text, unlike a <button>, keep the number on the phrase's line. */}
			{"\u2060"}
			<a
				href={`#${id}`}
				role="button"
				className={`${LEFT_OUT_OF_READER} cv-note-ref cv-locale-sans`}
				aria-controls={id}
				aria-describedby={id}
				aria-expanded={inMargin || isOpen}
				aria-label={t("actions.note", { number: n })}
				data-lit={isLit || undefined}
				onBlur={() => setIsLit(false)}
				onClick={(event) => {
					event.preventDefault();
					setIsOpen((open) => !open);
				}}
				onFocus={() => setIsLit(true)}
				onKeyDown={(event) => {
					if (event.key !== " ") return;
					event.preventDefault();
					setIsOpen((open) => !open);
				}}
				{...light}
			>
				{n}
			</a>
			<span
				id={id}
				role="note"
				className={`${LEFT_OUT_OF_READER} cv-note cv-locale-sans`}
				data-lit={isLit || undefined}
				data-open={isOpen || undefined}
				{...light}
			>
				<span className="cv-note-number" aria-hidden="true">
					{n}
				</span>
				{children}
			</span>
		</>
	);
}
