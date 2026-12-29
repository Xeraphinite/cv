"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";

import { cn } from "@/lib/utils";
import { type Turns, useTurns } from "./use-turns";

const TooltipProvider = TooltipPrimitive.Provider;

const TurnsContext = React.createContext<Turns | null>(null);

/** Takes turns with the other tooltips and with the cards. */
function Tooltip({
	open: openFromOutside,
	defaultOpen = false,
	onOpenChange,
	...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Root>) {
	const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
	const open = openFromOutside ?? ownOpen;
	const setOpen = (next: boolean) => {
		setOwnOpen(next);
		onOpenChange?.(next);
	};

	return (
		<TurnsContext.Provider value={useTurns(open, setOpen)}>
			<TooltipPrimitive.Root open={open} onOpenChange={setOpen} {...props} />
		</TurnsContext.Provider>
	);
}

const TooltipTrigger = React.forwardRef<
	React.ElementRef<typeof TooltipPrimitive.Trigger>,
	React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger>
>((props, ref) => {
	const turns = React.useContext(TurnsContext);
	return (
		<TooltipPrimitive.Trigger
			ref={ref}
			{...props}
			onPointerEnter={(event) => {
				props.onPointerEnter?.(event);
				turns?.onPointerEnter(event);
			}}
			onPointerLeave={(event) => {
				props.onPointerLeave?.(event);
				turns?.onPointerLeave();
			}}
			onPointerDown={(event) => {
				props.onPointerDown?.(event);
				turns?.onPointerDown();
			}}
		/>
	);
});
TooltipTrigger.displayName = TooltipPrimitive.Trigger.displayName;

const TooltipContent = React.forwardRef<
	React.ElementRef<typeof TooltipPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 8, ...props }, ref) => (
	<TooltipPrimitive.Portal>
		<TooltipPrimitive.Content
			ref={ref}
			sideOffset={sideOffset}
			className={cn(
				"cv-tip cv-locale-sans z-[120] origin-[--radix-tooltip-content-transform-origin] outline-none",
				className,
			)}
			{...props}
			data-turn={React.useContext(TurnsContext)?.turn || undefined}
		/>
	</TooltipPrimitive.Portal>
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
