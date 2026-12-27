"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";

/** How far down the window a section has to reach to be the current one. */
const READING_LINE = 0.35;

/**
 * The contents at the edge of the window: one short line for each section, and
 * the names on a slip of paper when the pointer or the keyboard gets there.
 */
export function PageContents({
	label,
	entries,
}: {
	label: string;
	entries: { id: string; title: string }[];
}) {
	const nav = useRef<HTMLElement>(null);
	const [open, setOpen] = useState(false);
	const [current, setCurrent] = useState(entries[0]?.id);
	/** The tap that opened the slip must not also follow the name under it. */
	const openedByTap = useRef(false);

	useEffect(() => {
		let frame = 0;
		const update = () => {
			frame = 0;
			const { scrollHeight } = document.documentElement;
			const atEnd = window.scrollY + window.innerHeight >= scrollHeight - 2;
			const reached = entries.filter(({ id }) => {
				const top = document.getElementById(id)?.getBoundingClientRect().top;
				return top !== undefined && top <= window.innerHeight * READING_LINE;
			});
			setCurrent((atEnd ? entries : reached).at(-1)?.id ?? entries[0]?.id);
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
				if (event.key === "Escape") setOpen(false);
			} else if (!nav.current?.contains(event.target as Node)) setOpen(false);
		};
		document.addEventListener("pointerdown", close);
		document.addEventListener("keydown", close);
		return () => {
			document.removeEventListener("pointerdown", close);
			document.removeEventListener("keydown", close);
		};
	}, [open]);

	return (
		<nav
			ref={nav}
			aria-label={label}
			className="cv-toc"
			data-open={open || undefined}
			onPointerEnter={(event) => {
				openedByTap.current = event.pointerType === "touch" && !open;
				setOpen(true);
			}}
			onPointerLeave={(event) =>
				event.pointerType === "mouse" && setOpen(false)
			}
			onFocus={() => setOpen(true)}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
			}}
			onClickCapture={(event) => {
				if (openedByTap.current) event.preventDefault();
				openedByTap.current = false;
			}}
		>
			<div className="cv-toc-lines" aria-hidden="true">
				{entries.map(({ id }) => (
					<span key={id} data-current={id === current || undefined} />
				))}
			</div>
			<ul className="cv-toc-names cv-locale-sans">
				{entries.map(({ id, title }) => (
					<li key={id}>
						<a
							href={`#${id}`}
							aria-current={id === current ? "location" : undefined}
							data-hover-sound="tick"
							className={clsx(id === current && "font-semibold")}
						>
							{title}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}
