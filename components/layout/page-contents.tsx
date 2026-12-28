"use client";

import clsx from "clsx";
import { useEffect, useId, useRef, useState } from "react";
import { type SectionIcon, TitleIcon } from "@/components/ui/section-title";

export interface ContentsEntry {
	id: SectionIcon;
	title: string;
	/** The parts of a long section. Only the contents on a phone list them. */
	items?: { id: string; title: string }[];
}

/** How far down the window a section has to reach to be the current one. */
const READING_LINE = 0.35;
/** In one column a title stays at the top. It is current once it is there. */
const TITLE_LINE = 66;

const inOneColumn = () => window.matchMedia("(max-width: 1023px)").matches;

/**
 * The contents of a long page: one short line for each section. Beside the text
 * they stand at the edge of the window, and the names come on a slip of paper
 * when the pointer or the keyboard gets there. In one column they stand at the
 * end of the title that stays at the top, and a tap lets the slip down.
 */
export function PageContents({
	label,
	entries,
}: {
	label: string;
	entries: ContentsEntry[];
}) {
	const slip = useId();
	const nav = useRef<HTMLElement>(null);
	const mark = useRef<HTMLButtonElement>(null);
	const [open, setOpen] = useState(false);
	const [current, setCurrent] = useState(0);
	const [isReading, setIsReading] = useState(false);
	/** The tap that opened the slip must not also follow the name under it. */
	const openedByTap = useRef(false);

	useEffect(() => {
		let frame = 0;
		const update = () => {
			frame = 0;
			const { scrollHeight } = document.documentElement;
			const line = inOneColumn()
				? TITLE_LINE
				: window.innerHeight * READING_LINE;
			const atEnd = window.scrollY + window.innerHeight >= scrollHeight - 2;
			const reached = entries.filter(({ id }) => {
				const top = document.getElementById(id)?.getBoundingClientRect().top;
				return top !== undefined && top <= line;
			}).length;
			setCurrent(Math.max(0, (atEnd ? entries.length : reached) - 1));
			setIsReading(window.scrollY > 24);
		};
		const schedule = () => {
			frame ||= requestAnimationFrame(update);
		};
		update();
		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("resize", schedule);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("resize", schedule);
		};
	}, [entries]);

	useEffect(() => {
		if (!open) return;
		const close = (event: Event) => {
			if (event instanceof KeyboardEvent) {
				if (event.key !== "Escape") return;
				setOpen(false);
				if (inOneColumn()) mark.current?.focus({ preventScroll: true });
			} else if (!nav.current?.contains(event.target as Node)) setOpen(false);
		};
		document.addEventListener("pointerdown", close);
		document.addEventListener("keydown", close);
		return () => {
			document.removeEventListener("pointerdown", close);
			document.removeEventListener("keydown", close);
		};
	}, [open]);

	const lines = entries.map(({ id }, index) => (
		<span
			key={id}
			data-current={index === current || undefined}
			data-read={index < current || undefined}
		/>
	));

	return (
		<nav
			ref={nav}
			aria-label={label}
			className="cv-toc"
			data-open={open || undefined}
			data-reading={isReading || undefined}
			onPointerEnter={(event) => {
				if (inOneColumn()) return;
				openedByTap.current = event.pointerType === "touch" && !open;
				setOpen(true);
			}}
			onPointerLeave={(event) =>
				event.pointerType === "mouse" && !inOneColumn() && setOpen(false)
			}
			onFocus={() => inOneColumn() || setOpen(true)}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
			}}
			onClickCapture={(event) => {
				if (openedByTap.current) event.preventDefault();
				openedByTap.current = false;
			}}
		>
			<button
				ref={mark}
				type="button"
				className="cv-toc-mark cv-locale-sans"
				aria-expanded={open}
				aria-controls={slip}
				data-sound="tick"
				onClick={() => setOpen(!open)}
			>
				<span className="cv-toc-word">{label}</span>
				<span className="cv-toc-ticks" aria-hidden="true">
					{lines}
				</span>
			</button>
			<div className="cv-toc-lines" aria-hidden="true">
				{lines}
			</div>
			<ul id={slip} className="cv-toc-names cv-locale-sans">
				{entries.map(({ id, title, items }, index) => (
					<li key={id}>
						<a
							href={`#${id}`}
							aria-current={index === current ? "location" : undefined}
							data-hover-sound="tick"
							className={clsx(index === current && "font-semibold")}
							onClick={() => inOneColumn() && setOpen(false)}
						>
							<TitleIcon icon={id} />
							{title}
						</a>
						{items?.length ? (
							<ul className="cv-toc-items">
								{items.map((item) => (
									<li key={item.id}>
										<a href={`#${item.id}`} onClick={() => setOpen(false)}>
											{item.title}
										</a>
									</li>
								))}
							</ul>
						) : null}
					</li>
				))}
			</ul>
		</nav>
	);
}
