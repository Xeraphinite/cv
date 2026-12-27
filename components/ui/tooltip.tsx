"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";

import { cn } from "@/lib/utils";

const TooltipProvider = TooltipPrimitive.Provider;

const Tooltip = TooltipPrimitive.Root;

let isHandWarm = false;

/** Fetches the hand of the tooltips while the first one is still waiting. */
function warmHand() {
	const root = document.documentElement;
	// The other file, which the margin uses, already holds all of Latin.
	if (isHandWarm || root.lang.startsWith("en")) return;
	isHandWarm = true;
	const family = getComputedStyle(root).getPropertyValue(
		"--font-wakaisho-tips",
	);
	if (family) void document.fonts.load(`1em ${family}`);
}

const TooltipTrigger = React.forwardRef<
	React.ElementRef<typeof TooltipPrimitive.Trigger>,
	React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger>
>((props, ref) => (
	<TooltipPrimitive.Trigger
		ref={ref}
		{...props}
		onPointerEnter={(event) => {
			props.onPointerEnter?.(event);
			warmHand();
		}}
	/>
));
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
				"cv-tip z-[120] origin-[--radix-tooltip-content-transform-origin] outline-none",
				className,
			)}
			{...props}
		/>
	</TooltipPrimitive.Portal>
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
