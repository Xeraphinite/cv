"use client";

import { type ReactNode, useRef, useState, useSyncExternalStore } from "react";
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

function subscribeToHover(notify: () => void) {
	const query = window.matchMedia("(hover: none)");
	query.addEventListener("change", notify);
	return () => query.removeEventListener("change", notify);
}

const needsTap = () => window.matchMedia("(hover: none)").matches;

export function SkillItemBadge({ item, inline, inIndex }: SkillItemBadgeProps) {
	// Keep native links in the initial HTML, including for JS-free readers.
	const tapForDetails = useSyncExternalStore(
		subscribeToHover,
		needsTap,
		() => false,
	);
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

	if (item.description && (tapForDetails || !item.url)) {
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
					{item.url && (
						<a
							href={item.url}
							target="_blank"
							rel="noreferrer"
							className="inline-url-link inline-flex min-h-10 items-center gap-1 font-semibold"
						>
							{item.text}
							<Icon icon="mingcute:arrow-right-up-fill" aria-hidden="true" />
						</a>
					)}
				</PopoverContent>
			</Popover>
		);
	}

	if (!item.url) return <span className={className}>{content}</span>;
	return (
		<SkillLink item={item} className={className} inIndex={inIndex}>
			{content}
		</SkillLink>
	);
}

function SkillLink({
	item,
	className,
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

	const link = (
		<a
			ref={anchor}
			href={item.url}
			target="_blank"
			rel="noreferrer"
			className={className}
		>
			{children}
		</a>
	);
	if (!item.description) return link;

	// A fast jump between links must not inherit the previous note's pointer grace area.
	return (
		<TooltipProvider delayDuration={150}>
			<Tooltip onOpenChange={placeNote} disableHoverableContent={!!margin}>
				<TooltipTrigger asChild>{link}</TooltipTrigger>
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
