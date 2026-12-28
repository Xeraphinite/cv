"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AnimatedHanziSignature } from "@/components/sections/animated-hanzi-signature";
import { BioMark, type BioMarkEffect } from "@/components/sections/bio-mark";
import { LauraTitle } from "@/components/sections/laura-title";
import { DotModel } from "@/components/ui/dot-model";
import { DotPortrait } from "@/components/ui/dot-portrait";
import { Icon } from "@/components/ui/icon";
import { CARD, nameCardOf, PORTRAIT, QR } from "@/lib/name-card";
import { drawNameCard } from "@/lib/name-card-image";
import { qrPath } from "@/lib/site-qr";
import type { CVData, Locale } from "@/lib/types/cv";
import { useTurningCard } from "./use-turning-card";

const percent = (value: number, whole: number) => `${(value / whole) * 100}%`;
const across = (value: number) => percent(value, CARD.width);
const down = (value: number) => percent(value, CARD.height);

/** What the owner calls themself in the About text: `<BioMark effect="…">`. */
function marksOf(bio = "") {
	return Array.from(
		bio.matchAll(/<BioMark effect="(\w+)">([^]*?)<\/BioMark>/g),
		([, effect, text]) => ({
			effect: effect as BioMarkEffect,
			text: text.replace(/<[^>]+>|[\u200b\u2060]/g, ""),
		}),
	);
}

/** Quick, because a screenshot may come at any time. */
const WRITING_MS = 1500;

type Outcome = "done" | "failed";

/** A button that says for a moment how it went. */
function Tool({
	icon,
	label,
	onUse,
}: {
	icon: string;
	label: string;
	onUse: () => Promise<Outcome | undefined> | undefined;
}) {
	const t = useTranslations("card");
	const [outcome, setOutcome] = useState<Outcome>();

	useEffect(() => {
		if (!outcome) return;
		const timeout = window.setTimeout(() => setOutcome(undefined), 1800);
		return () => window.clearTimeout(timeout);
	}, [outcome]);

	return (
		<button
			type="button"
			className="cv-name-card-tool"
			onClick={() => void onUse()?.then(setOutcome, () => setOutcome("failed"))}
		>
			<Icon icon={outcome === "done" ? "mingcute:check-line" : icon} />
			<span aria-live="polite">{outcome ? t(outcome) : label}</span>
		</button>
	);
}

/**
 * The owner's name card. It turns when it is dragged, and a tap shows its back.
 * The tools below make still copies of the front, as a picture or as text.
 */
export default function NameCardDialog({
	hero,
	email,
	open,
	onOpenChange,
	onClosed,
}: {
	hero: CVData["hero"];
	email: string;
	/** Puts the focus back where it came from. */
	onClosed: () => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const t = useTranslations("card");
	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay className="cv-name-card-veil" />
				<Dialog.Content
					className="cv-name-card-stage"
					aria-describedby={undefined}
					onCloseAutoFocus={onClosed}
					onClick={(event) =>
						event.target === event.currentTarget && onOpenChange(false)
					}
				>
					<Dialog.Title className="sr-only">{t("title")}</Dialog.Title>
					<Card hero={hero} email={email} />
					<Dialog.Close className="cv-name-card-close" aria-label={t("close")}>
						<Icon icon="mingcute:close-line" />
					</Dialog.Close>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

function Card({ hero, email }: { hero: CVData["hero"]; email: string }) {
	const t = useTranslations("card");
	const locale = useLocale() as Locale;
	const card = useMemo(
		() => nameCardOf(hero, email, locale),
		[hero, email, locale],
	);
	const { side, flip, sheet, figure, handlers } = useTurningCard();
	const picture = useRef<Promise<Blob>>(undefined);
	const [portraitWidth, setPortraitWidth] = useState<number>();
	const [canSend, setCanSend] = useState(false);
	const avatar = hero.avatar;
	const fileName = `${card.latin.text.replace(/\s*\([^)]*\)/g, "").replaceAll(" ", "-")}.png`;

	// Safari shares and copies only right after a tap, so the picture is ready
	// before that.
	useEffect(() => {
		const drawing = drawNameCard(card, { avatar, locale });
		picture.current = drawing;
		drawing
			.then((blob) => {
				const files = [new File([blob], fileName, { type: blob.type })];
				setCanSend(
					window.matchMedia("(pointer: coarse)").matches &&
						(navigator.canShare?.({ files }) ?? false),
				);
			})
			.catch(() => {});
	}, [card, avatar, locale, fileName]);

	// The portrait keeps whole pixels for its dots at any width of the card.
	useEffect(() => {
		const target = sheet.current;
		if (!target) return;
		const observer = new ResizeObserver(() => {
			const density = window.devicePixelRatio || 1;
			const dot = Math.max(1, Math.floor(density + 0.4));
			const width = (target.offsetWidth * PORTRAIT.size) / CARD.width;
			setPortraitWidth((Math.round((width * density) / dot) * dot) / density);
		});
		observer.observe(target);
		return () => observer.disconnect();
	}, [sheet]);

	const blob = () => picture.current ?? Promise.reject(new Error("No picture"));

	const tools: ReactNode[] = [
		canSend ? (
			<Tool
				key="send"
				icon="mingcute:share-2-line"
				label={t("send")}
				onUse={async () => {
					const file = new File([await blob()], fileName, {
						type: "image/png",
					});
					// Closing the system's sheet is not a failure.
					await navigator.share({ files: [file] }).catch((error: Error) => {
						if (error.name !== "AbortError") throw error;
					});
					return undefined;
				}}
			/>
		) : (
			<Tool
				key="save"
				icon="mingcute:download-2-line"
				label={t("save")}
				onUse={async () => {
					const url = URL.createObjectURL(await blob());
					const link = document.createElement("a");
					link.href = url;
					link.download = fileName;
					link.click();
					window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
					return "done" as const;
				}}
			/>
		),
		<Tool
			key="image"
			icon="mingcute:pic-line"
			label={t("copyImage")}
			onUse={async () => {
				await navigator.clipboard.write([
					new ClipboardItem({ "image/png": blob() }),
				]);
				return "done" as const;
			}}
		/>,
		<Tool
			key="text"
			icon="mingcute:copy-2-line"
			label={t("copyText")}
			onUse={async () => {
				await navigator.clipboard.writeText(card.text);
				return "done" as const;
			}}
		/>,
		<Tool
			key="flip"
			icon="mingcute:refresh-1-line"
			label={t("flip")}
			onUse={() => {
				flip();
				return undefined;
			}}
		/>,
	];

	return (
		<>
			<div className="cv-name-card" {...handlers}>
				<div ref={sheet} className="cv-name-card-sheet">
					<div className="cv-name-card-face" inert={side === "back"}>
						<div
							ref={figure}
							className="cv-name-card-portrait"
							style={{
								left: across(PORTRAIT.x + PORTRAIT.size / 2),
								top: down(PORTRAIT.y),
								width: portraitWidth,
								height: portraitWidth,
								marginLeft: portraitWidth && -portraitWidth / 2,
							}}
						>
							{portraitWidth ? (
								<DotPortrait src={avatar} alt="" width={portraitWidth} />
							) : null}
						</div>
						<div
							className="cv-name-card-name"
							style={{
								left: across(card.name.x),
								top: down(card.name.y),
								width: across(card.name.width),
							}}
						>
							<AnimatedHanziSignature
								text={card.name.text}
								reading={card.name.reading}
								writtenIn={
									window.matchMedia("(prefers-reduced-motion: reduce)").matches
										? undefined
										: WRITING_MS
								}
							/>
						</div>
						<div
							className="cv-name-card-latin"
							style={{
								left: across(card.latin.x),
								top: down(card.latin.y),
								width: across(card.latin.width),
							}}
						>
							<LauraTitle text={card.latin.text} />
						</div>
						{/* biome-ignore lint/a11y/noSvgWithoutTitle: its texts are real text. */}
						<svg viewBox={`0 0 ${CARD.width} ${CARD.height}`}>
							{card.lines.map((line) => {
								const text = (
									<text
										x={line.x}
										y={line.y}
										fontSize={line.size}
										fontWeight={line.weight}
										fillOpacity={line.tone}
										className={`cv-locale-${line.face}`}
									>
										{line.text}
									</text>
								);
								return line.key === "email" ? (
									<a key={line.key} href={`mailto:${line.text}`}>
										{text}
									</a>
								) : (
									<g key={line.key}>{text}</g>
								);
							})}
							<path
								d={qrPath(locale)}
								transform={`translate(${QR.x} ${QR.y}) scale(${QR.module})`}
								shapeRendering="crispEdges"
							/>
						</svg>
					</div>
					<div
						className="cv-name-card-face cv-name-card-back"
						data-white-paper
						inert={side === "front"}
					>
						<ul className="cv-locale-serif">
							{marksOf(hero.bio).map(({ effect, text }) => (
								<li key={effect}>
									<BioMark effect={effect}>{text}</BioMark>
								</li>
							))}
						</ul>
						<DotModel scene="keycap" />
					</div>
				</div>
			</div>
			<div className="cv-name-card-tools cv-locale-sans">{tools}</div>
		</>
	);
}
