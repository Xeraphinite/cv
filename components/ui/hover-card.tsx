"use client";

import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import Link from "next/link";
import * as React from "react";
import { playSoftly } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface CardState {
	open: boolean;
	setOpen: (open: boolean) => void;
	/** A finger used the trigger last, so the card is a stop on the way. */
	byTouch: boolean;
	setByTouch: (byTouch: boolean) => void;
	onTap?: () => void;
}

const CardContext = React.createContext<CardState | null>(null);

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
		if (next && !open) playSoftly("page", 0.3);
		setOwnOpen(next);
		onOpenChange?.(next);
	};

	return (
		<CardContext.Provider value={{ open, setOpen, byTouch, setByTouch, onTap }}>
			<HoverCardPrimitive.Root
				open={open}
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
	const press = React.useRef({ byTouch: false, wasOpen: false });

	return (
		<HoverCardPrimitive.Trigger
			ref={ref}
			{...props}
			onPointerEnter={(event) => {
				props.onPointerEnter?.(event);
				card?.setByTouch(event.pointerType === "touch");
			}}
			onPointerDown={(event) => {
				props.onPointerDown?.(event);
				const byTouch = event.pointerType === "touch";
				press.current = { byTouch, wasOpen: Boolean(card?.open) };
				card?.setByTouch(byTouch);
			}}
			onFocus={(event) => {
				props.onFocus?.(event);
				// A tap also focuses the link. Only the click that follows may open the
				// card, and a tooltip on the same link stays closed.
				if (
					press.current.byTouch &&
					!event.currentTarget.matches(":focus-visible")
				)
					event.preventDefault();
			}}
			onClick={(event) => {
				props.onClick?.(event);
				// Keyboards and screen readers click without a pointer and follow the link.
				if (!press.current.byTouch || event.detail === 0) return;
				event.preventDefault();
				if (card?.onTap) card.onTap();
				else card?.setOpen(!press.current.wasOpen);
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
		{ align = "center", children, className, link, sideOffset = 4, ...props },
		ref,
	) => {
		const card = React.useContext(CardContext);
		// A page of this site opens without loading everything again.
		const Anchor = link?.href.startsWith("/") && !link.download ? Link : "a";

		return (
			<HoverCardPrimitive.Portal>
				<HoverCardPrimitive.Content
					ref={ref}
					align={align}
					sideOffset={sideOffset}
					className={cn(
						"data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-[70] w-64 origin-[--radix-hover-card-content-transform-origin] rounded-2xl bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=closed]:animate-out data-[state=open]:animate-in",
						className,
					)}
					{...props}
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
