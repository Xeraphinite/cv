"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AnimatedHanziSignature } from "@/components/sections/animated-hanzi-signature";
import { LauraTitle } from "@/components/sections/laura-title";
import { Icon } from "@/components/ui/icon";
import { mountBack } from "@/lib/name-card/back";
import { mountFront } from "@/lib/name-card/front";
import { CARDS, nameCardOf, type Shape } from "@/lib/name-card/layout";
import { drawNameCard } from "@/lib/name-card/picture";
import type { CVData, Locale } from "@/lib/types/cv";
import { useTurningCard } from "./use-turning-card";

/** What the owner calls themself in the About text: `<BioMark effect="…">`. */
const marksOf = (bio = "") =>
	Array.from(bio.matchAll(/<BioMark[^>]*>([^]*?)<\/BioMark>/g), ([, text]) =>
		text.replace(/<[^>]+>|[\u200b\u2060]/g, ""),
	);

/** A lying card where there is room for it, and a standing one on a phone. */
const shapeOfWindow = (): Shape =>
	window.innerWidth >= 640 || window.innerWidth > window.innerHeight
		? "wide"
		: "tall";

/** Quick, because a screenshot may come at any time. */
const WRITING_MS = 1500;
/** About the time that the card needs to turn. */
const TURNING_MS = 450;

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
 * The tools below make a still picture of the side that is up, and copy the text.
 */
export default function NameCardDialog({
	hero,
	contact,
	open,
	onOpenChange,
	onClosed,
}: {
	hero: CVData["hero"];
	/** The address and the name on GitHub. */
	contact: { email: string; github: string };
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
					<Card hero={hero} contact={contact} />
					<Dialog.Close className="cv-name-card-close" aria-label={t("close")}>
						<Icon icon="mingcute:close-line" />
					</Dialog.Close>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

function Card({
	hero,
	contact: { email, github },
}: {
	hero: CVData["hero"];
	contact: { email: string; github: string };
}) {
	const t = useTranslations("card");
	const locale = useLocale() as Locale;
	const [shape, setShape] = useState(shapeOfWindow);
	const card = useMemo(
		() =>
			nameCardOf(
				hero,
				{ email, github },
				{ email: t("email"), website: t("website") },
				locale,
				shape,
			),
		[hero, email, github, t, locale, shape],
	);
	const { side, flip, sheet, handlers } = useTurningCard();
	const frame = useRef<HTMLDivElement>(null);
	const net = useRef<HTMLCanvasElement>(null);
	const boardCanvas = useRef<HTMLCanvasElement>(null);
	const board = useRef<ReturnType<typeof mountBack>>(undefined);
	const picture = useRef<Promise<Blob>>(undefined);
	const [canSend, setCanSend] = useState(false);
	const fileName = [
		card.latin.text.replace(/\s*\([^)]*\)/g, "").replaceAll(" ", "-"),
		side === "back" && "back",
	]
		.filter(Boolean)
		.join("-")
		.concat(".png");

	useEffect(() => {
		const canvas = net.current;
		const face = canvas?.parentElement;
		return face ? mountFront(face, canvas, shape, locale) : undefined;
	}, [shape, locale]);

	useEffect(() => {
		const canvas = boardCanvas.current;
		const face = canvas?.parentElement;
		if (!face) return;
		const mounted = mountBack(face, canvas, shape, locale);
		board.current = mounted;
		return mounted.remove;
	}, [shape, locale]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: a new shape has a new board.
	useEffect(() => {
		// The lines wait until the card has turned.
		const timeout = window.setTimeout(
			() => board.current?.run(side === "back"),
			side === "back" ? TURNING_MS : 0,
		);
		return () => window.clearTimeout(timeout);
	}, [side, shape, locale]);

	// Safari shares and copies only right after a tap, so the picture of the side
	// that is up is ready before that.
	useEffect(() => {
		let isOver = false;
		const drawing = new Promise<void>((resolve) => {
			window.setTimeout(resolve, side === "back" ? 2 * TURNING_MS : 0);
		}).then(() => {
			if (isOver) throw new Error("Another side is up");
			return drawNameCard(card, side, locale);
		});
		picture.current = drawing;
		drawing
			.then((blob) => {
				const files = [new File([blob], "card.png", { type: blob.type })];
				setCanSend(
					window.matchMedia("(pointer: coarse)").matches &&
						(navigator.canShare?.({ files }) ?? false),
				);
			})
			.catch(() => {});
		return () => {
			isOver = true;
		};
	}, [card, side, locale]);

	const turnShape = () => {
		setShape(shape === "wide" ? "tall" : "wide");
		const isCalm = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		const lean = shape === "wide" ? -14 : 14;
		frame.current?.animate(
			[
				{
					opacity: 0,
					transform: isCalm ? "none" : `rotate(${lean}deg) scale(0.94)`,
				},
				{ opacity: 1, transform: "none" },
			],
			{ duration: 360, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
		);
	};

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
			key="shape"
			icon={
				shape === "wide"
					? "mingcute:rectangle-vertical-line"
					: "mingcute:rectangle-line"
			}
			label={t(shape === "wide" ? "stand" : "lie")}
			onUse={() => {
				turnShape();
				return undefined;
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

	const { width, height } = CARDS[shape];
	const across = (value: number) => `${(value / width) * 100}%`;
	const down = (value: number) => `${(value / height) * 100}%`;

	return (
		<>
			<div
				ref={frame}
				className="cv-name-card"
				data-shape={shape}
				{...handlers}
			>
				<div ref={sheet} className="cv-name-card-sheet" data-at-rest="">
					<div className="cv-name-card-face" inert={side === "back"}>
						<canvas ref={net} aria-hidden="true" />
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
						<svg viewBox={`0 0 ${width} ${height}`}>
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
								return line.href ? (
									<a
										key={line.key}
										href={line.href}
										{...(line.href.startsWith("http")
											? { target: "_blank", rel: "noreferrer" }
											: {})}
									>
										{text}
									</a>
								) : (
									<g key={line.key}>{text}</g>
								);
							})}
						</svg>
					</div>
					<div
						className="cv-name-card-face cv-name-card-back"
						inert={side === "front"}
					>
						<canvas
							ref={boardCanvas}
							role="img"
							aria-label={marksOf(hero.bio).join(locale === "en" ? ", " : "、")}
						/>
					</div>
				</div>
			</div>
			<div className="cv-name-card-tools cv-locale-sans">{tools}</div>
		</>
	);
}
