"use client";

import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import Link from "next/link";
import * as React from "react";
import { playSoftly } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { type Turns, useTurns } from "./use-turns";

interface CardState {
	open: boolean;
	setOpen: (open: boolean) => void;
	/** A finger used the trigger last, so the card is a stop on the way. */
	byTouch: boolean;
	setByTouch: (byTouch: boolean) => void;
	onTap?: () => void;
	turns: Turns;
}

const CardContext = React.createContext<CardState | null>(null);

/**
 * What pressed the page last. A phone sends the click of a near miss to the
 * closest link, but not the press, so a link cannot learn this by itself.
 */
const press = { count: 0, byTouch: false };
if (typeof window !== "undefined") {
	window.addEventListener(
		"pointerdown",
		(event) => {
			press.count++;
			press.byTouch = event.pointerType === "touch";
		},
		{ capture: true, passive: true },
	);
}

/** How far a finger may land inside a card and still mean the name beside it. */
const REACH = 16;
/** A tap this soon after a card appears was meant for the text below it. */
const SETTLE_MS = 350;
const NAMES = 'a, button, [role="button"]';

/** The name that a tap on a card was meant for, if it was not the card. */
function nameBeside(card: Element, x: number, y: number, isNew: boolean) {
	const { top, bottom, left, right } = card.getBoundingClientRect();
	const outside = [
		[y - top, x, top - 1],
		[bottom - y, x, bottom + 1],
		[x - left, left - 1, y],
		[right - x, right + 1, y],
	].flatMap(([depth, px, py]) =>
		depth < REACH ? [document.elementFromPoint(px, py)] : [],
	);
	const below = isNew ? document.elementsFromPoint(x, y) : [];
	return [...outside, ...below]
		.map((element) => element?.closest<HTMLElement>(NAMES))
		.find(
			(name) => name && !card.contains(name) && name.dataset.state !== "open",
		);
}

/**
 * A card that opens on hover, on keyboard focus and with a tap. A finger cannot
 * hover, so its first tap on a link opens the card, and the card then leads on.
 */
function HoverCard({
	open: openFromOutside,
	defaultOpen = false,
	onOpenChange,
	touchOnly = false,
	onTap,
	openDelay = 140,
	closeDelay = 120,
	...props
}: React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Root> & {
	/** Never opens on hover or focus, for links that need no preview there. */
	touchOnly?: boolean;
	/** Takes the tap of a finger, for what is too long to read in a card. */
	onTap?: () => void;
}) {
	const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
	const [byTouch, setByTouch] = React.useState(false);
	const open = openFromOutside ?? ownOpen;
	const setOpen = (next: boolean) => {
		// A card is a sheet of paper put down beside the word.
		if (next && !open) playSoftly("page");
		setOwnOpen(next);
		onOpenChange?.(next);
	};
	const turns = useTurns(open, setOpen, !touchOnly);

	return (
		<CardContext.Provider
			value={{ open, setOpen, byTouch, setByTouch, onTap, turns }}
		>
			<HoverCardPrimitive.Root
				open={open}
				openDelay={openDelay}
				closeDelay={closeDelay}
				onOpenChange={(next) => {
					if (!next || !touchOnly) setOpen(next);
				}}
				{...props}
			/>
		</CardContext.Provider>
	);
}

const HoverCardTrigger = React.forwardRef<
	React.ElementRef<typeof HoverCardPrimitive.Trigger>,
	React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Trigger>
>((props, ref) => {
	const card = React.useContext(CardContext);
	const pressed = React.useRef({ count: 0, wasOpen: false });

	return (
		<HoverCardPrimitive.Trigger
			ref={ref}
			{...props}
			onPointerEnter={(event) => {
				props.onPointerEnter?.(event);
				card?.setByTouch(event.pointerType === "touch");
				card?.turns.onPointerEnter(event);
			}}
			onPointerLeave={(event) => {
				props.onPointerLeave?.(event);
				card?.turns.onPointerLeave();
			}}
			onPointerDown={(event) => {
				props.onPointerDown?.(event);
				pressed.current = {
					count: press.count,
					wasOpen: Boolean(card?.open),
				};
				card?.setByTouch(event.pointerType === "touch");
				card?.turns.onPointerDown();
			}}
			onFocus={(event) => {
				props.onFocus?.(event);
				// A tap also focuses the link. Only the click that follows may open the
				// card, and a tooltip on the same link stays closed.
				if (press.byTouch && !event.currentTarget.matches(":focus-visible"))
					event.preventDefault();
			}}
			onClick={(event) => {
				props.onClick?.(event);
				// Keyboards and screen readers click without a pointer and follow the link.
				if (!press.byTouch || event.detail === 0) return;
				event.preventDefault();
				if (card?.onTap) {
					card.onTap();
					return;
				}
				const { count, wasOpen } = pressed.current;
				card?.setByTouch(true);
				card?.setOpen(count === press.count ? !wasOpen : !card.open);
			}}
		/>
	);
});
HoverCardTrigger.displayName = HoverCardPrimitive.Trigger.displayName;

/** Where the trigger leads. After a tap, the whole card is this link. */
export interface HoverCardLink {
	href: string;
	external?: boolean;
	download?: string;
}

const HoverCardContent = React.forwardRef<
	React.ElementRef<typeof HoverCardPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Content> & {
		link?: HoverCardLink;
	}
>(
	(
		{
			align = "center",
			children,
			className,
			link,
			side,
			sideOffset = 4,
			...props
		},
		ref,
	) => {
		const card = React.useContext(CardContext);
		const openedAt = React.useRef(0);
		const isOpen = card?.open;
		React.useEffect(() => {
			if (isOpen) openedAt.current = performance.now();
		}, [isOpen]);
		// Above the name, the card leaves the next names free for the finger.
		const place = link && card?.byTouch && side === "bottom" ? "top" : side;

		const passOn = (event: React.MouseEvent) => {
			if (!link || !card?.byTouch || event.detail === 0) return;
			const isNew = performance.now() - openedAt.current < SETTLE_MS;
			const { clientX, clientY, currentTarget } = event;
			const name = nameBeside(currentTarget, clientX, clientY, isNew);
			if (!name && !isNew) return;
			event.preventDefault();
			event.stopPropagation();
			if (!name) return;
			card.setOpen(false);
			name.dispatchEvent(
				new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
			);
		};
		// A page of this site opens without loading everything again.
		const Anchor = link?.href.startsWith("/") && !link.download ? Link : "a";

		return (
			<HoverCardPrimitive.Portal>
				<HoverCardPrimitive.Content
					ref={ref}
					align={align}
					side={place}
					sideOffset={sideOffset}
					className={cn(
						"data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-[70] w-64 origin-[--radix-hover-card-content-transform-origin] rounded-2xl bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=closed]:animate-out data-[state=open]:animate-in",
						className,
					)}
					{...props}
					data-turn={card?.turns.turn || undefined}
					onClickCapture={passOn}
				>
					{link && card?.byTouch ? (
						<Anchor
							className="cv-card-link"
							href={link.href}
							download={link.download}
							target={link.external ? "_blank" : undefined}
							rel={link.external ? "noopener noreferrer" : undefined}
						>
							{children}
						</Anchor>
					) : (
						children
					)}
				</HoverCardPrimitive.Content>
			</HoverCardPrimitive.Portal>
		);
	},
);
HoverCardContent.displayName = HoverCardPrimitive.Content.displayName;

export { HoverCard, HoverCardContent, HoverCardTrigger };
