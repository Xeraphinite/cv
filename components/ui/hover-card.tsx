"use client";

import * as HoverCardPrimitive from "@radix-ui/react-hover-card";
import * as React from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

interface CardState {
	open: boolean;
	setOpen: (open: boolean) => void;
	/** A finger used the trigger last, so the card is a stop on the way. */
	byTouch: boolean;
	setByTouch: (byTouch: boolean) => void;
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
	...props
}: React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Root>) {
	const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
	const [byTouch, setByTouch] = React.useState(false);
	const open = openFromOutside ?? ownOpen;
	const setOpen = (next: boolean) => {
		setOwnOpen(next);
		onOpenChange?.(next);
	};

	return (
		<CardContext.Provider value={{ open, setOpen, byTouch, setByTouch }}>
			<HoverCardPrimitive.Root open={open} onOpenChange={setOpen} {...props} />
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
			onClick={(event) => {
				props.onClick?.(event);
				// Keyboards and screen readers click without a pointer and follow the link.
				if (!press.current.byTouch || event.detail === 0) return;
				event.preventDefault();
				card?.setOpen(!press.current.wasOpen);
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
	/** Adds a line that names the action, for cards that do not show one. */
	label?: string;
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
						<a
							className="cv-card-link"
							href={link.href}
							download={link.download}
							target={link.external ? "_blank" : undefined}
							rel={link.external ? "noopener noreferrer" : undefined}
						>
							{children}
							{link.label ? (
								<span className="cv-card-link-label">
									{link.label}
									<Icon
										icon="mingcute:arrow-right-up-fill"
										aria-hidden="true"
									/>
								</span>
							) : null}
						</a>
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
