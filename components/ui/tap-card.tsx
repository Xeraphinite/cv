import type { ReactNode } from "react";
import { CardCaption } from "@/components/ui/card-caption";
import {
	HoverCard,
	HoverCardContent,
	type HoverCardLink,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Says where a link leads after a tap, and a tap on the card goes there.
 * With a mouse or a keyboard the link stays an ordinary link.
 */
export function TapCard({
	link,
	card,
	side = "bottom",
	className = "cv-hover-card",
	children,
}: {
	link: HoverCardLink;
	card: ReactNode;
	side?: "top" | "bottom";
	className?: string;
	children: ReactNode;
}) {
	return (
		<HoverCard touchOnly>
			<HoverCardTrigger asChild>{children}</HoverCardTrigger>
			<HoverCardContent
				side={side}
				align="start"
				sideOffset={8}
				collisionPadding={16}
				className={className}
				link={link}
			>
				{card}
			</HoverCardContent>
		</HoverCard>
	);
}

/** A page of this site with a note: a tooltip on hover, a card after a tap. */
export function NotedLink({
	href,
	title,
	note,
	align,
	children,
}: {
	href: string;
	title: string;
	note: string;
	align?: "start" | "center";
	children: ReactNode;
}) {
	return (
		<Tooltip>
			<TapCard
				link={{ href }}
				side="top"
				card={<CardCaption title={title} detail={note} />}
			>
				<TooltipTrigger asChild>{children}</TooltipTrigger>
			</TapCard>
			<TooltipContent side="top" align={align}>
				<span>{note}</span>
			</TooltipContent>
		</Tooltip>
	);
}
