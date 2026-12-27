"use client";

import { type ReactNode, useRef, useState } from "react";
import { Icon, type IconifyIcon } from "@/components/ui/icon";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { TapCard } from "@/components/ui/tap-card";
import marks from "@/lib/skill-icons.generated.json";
import { cn } from "@/lib/utils";

export interface SkillItemBadgeData {
	text: string;
	icon?: string;
	url?: string;
	code?: boolean;
	description?: string;
}

interface SkillItemBadgeProps {
	item: SkillItemBadgeData;
	/** Set the skill as a word in a sentence instead of a chip in a list. */
	inline?: boolean;
	/** Show the description beside the heading of a skill list. */
	inIndex?: boolean;
}

const skillIcons: Record<string, IconifyIcon> = marks;

export function SkillItemBadge({ item, inline, inIndex }: SkillItemBadgeProps) {
	const icon =
		item.icon ||
		(Object.hasOwn(skillIcons, item.text) && skillIcons[item.text]);
	const className = cn(
		"cv-locale-sans whitespace-nowrap font-medium no-underline hover:no-underline",
		inline
			? "cv-skill-word cv-word"
			: "cv-press cv-skill-item inline-flex shrink-0 items-center gap-1.5 text-foreground/90",
	);
	const content = (
		<>
			{icon || item.url ? (
				<Icon
					icon={icon || "mingcute:link-line"}
					aria-hidden="true"
					className={cn(
						"shrink-0",
						item.icon?.startsWith("twemoji:flag-") && "cv-skill-flag",
					)}
				/>
			) : null}
			<span>{item.text}</span>
		</>
	);

	if (item.description && !item.url) {
		return (
			<Popover>
				<PopoverTrigger asChild>
					<button type="button" className={className}>
						{content}
					</button>
				</PopoverTrigger>
				<PopoverContent
					aria-label={item.text}
					side="top"
					sideOffset={6}
					collisionPadding={14}
					className="cv-skill-note cv-locale-sans"
				>
					<p>{item.description}</p>
				</PopoverContent>
			</Popover>
		);
	}

	if (!item.url) return <span className={className}>{content}</span>;
	return (
		<SkillLink
			item={item}
			className={className}
			inline={inline}
			inIndex={inIndex}
		>
			{content}
		</SkillLink>
	);
}

function SkillLink({
	item,
	className,
	inline,
	inIndex,
	children,
}: SkillItemBadgeProps & { className: string; children: ReactNode }) {
	const anchor = useRef<HTMLAnchorElement>(null);
	const [margin, setMargin] = useState<{
		sideOffset: number;
		alignOffset: number;
	} | null>(null);

	function placeNote(open: boolean) {
		if (!open || !inIndex || !anchor.current) return;
		const heading = anchor.current
			.closest("#skills")
			?.querySelector("h2")
			?.getBoundingClientRect();
		// Use the space beside the heading only while it's visible. On narrow
		// screens and after scrolling past the heading, stay next to the link.
		if (!heading || heading.width < 620 || heading.top < 50) {
			setMargin(null);
			return;
		}
		const link = anchor.current.getBoundingClientRect();
		setMargin({
			sideOffset: link.top - heading.bottom - 5,
			alignOffset: link.right - heading.right,
		});
	}

	const href = item.url ?? "";
	const anchorElement = (
		<a
			ref={anchor}
			href={href}
			target="_blank"
			rel="noreferrer"
			className={className}
		>
			{children}
		</a>
	);
	const link = (
		<TapCard
			link={{ href, external: true }}
			// The model of a name in a sentence stands above it.
			side={inline ? "bottom" : "top"}
			className="cv-skill-note cv-skill-tap cv-locale-sans"
			card={
				<>
					<p>
						{item.description ?? new URL(href).hostname.replace(/^www\./, "")}
					</p>
					<p className="cv-skill-note-link">
						{item.text}
						<Icon icon="mingcute:arrow-right-up-fill" aria-hidden="true" />
					</p>
				</>
			}
		>
			{item.description ? (
				<TooltipTrigger asChild>{anchorElement}</TooltipTrigger>
			) : (
				anchorElement
			)}
		</TapCard>
	);
	if (!item.description) return link;

	// A fast jump between links must not inherit the previous note's pointer grace area.
	return (
		<TooltipProvider delayDuration={150}>
			<Tooltip onOpenChange={placeNote} disableHoverableContent={!!margin}>
				{link}
				<TooltipContent
					side="top"
					sticky={margin ? "always" : "partial"}
					align={margin ? "end" : "start"}
					alignOffset={margin?.alignOffset}
					collisionPadding={14}
					sideOffset={margin?.sideOffset ?? 4}
					className={cn("cv-skill-note", margin && "cv-skill-margin-note")}
				>
					{item.description}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}
