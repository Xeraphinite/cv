"use client";

import type { ReactNode } from "react";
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
}

const skillIcons: Record<string, IconifyIcon> = marks;

export function SkillItemBadge({ item, inline }: SkillItemBadgeProps) {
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
						item.icon?.startsWith("twemoji:flag-") && "cv-flag",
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
					{/* Safari's Reader leaves a <button> out of the text. */}
					<span
						role="button"
						tabIndex={0}
						className={className}
						data-hover-sound="tick"
						onKeyDown={(event) => {
							if (event.key !== "Enter" && event.key !== " ") return;
							event.preventDefault();
							event.currentTarget.click();
						}}
					>
						{content}
					</span>
				</PopoverTrigger>
				<PopoverContent
					aria-label={item.text}
					side="top"
					sideOffset={6}
					collisionPadding={14}
					className="cv-tip cv-tip-card cv-locale-sans"
				>
					<p>{item.description}</p>
				</PopoverContent>
			</Popover>
		);
	}

	if (!item.url) return <span className={className}>{content}</span>;
	return (
		<SkillLink item={item} className={className} inline={inline}>
			{content}
		</SkillLink>
	);
}

function SkillLink({
	item,
	className,
	inline,
	children,
}: SkillItemBadgeProps & { className: string; children: ReactNode }) {
	const href = item.url ?? "";
	const anchorElement = (
		<a
			href={href}
			target="_blank"
			rel="noreferrer"
			className={className}
			data-hover-sound="tick"
		>
			{children}
		</a>
	);
	// The model of a name in a sentence stands above it.
	const side = inline ? "bottom" : "top";
	const link = (
		<TapCard
			link={{ href, external: true }}
			side={side}
			className="cv-tip cv-tip-card cv-locale-sans"
			card={
				<>
					<p>
						{item.description ?? new URL(href).hostname.replace(/^www\./, "")}
					</p>
					<p className="cv-tip-link">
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
			<Tooltip>
				{link}
				<TooltipContent
					side={side}
					align="start"
					collisionPadding={14}
					sideOffset={4}
				>
					{item.description}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}
