"use client";

import { Icon } from "@/components/ui/icon";
import { Badge } from "@/components/ui/badge";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface SkillItemBadgeData {
	text: string;
	icon?: string;
	url?: string;
	code?: boolean;
	description?: string;
	fontFamily?: "sans" | "serif";
}

interface SkillItemBadgeProps {
	item: SkillItemBadgeData;
}

function SkillBadgeContent({ item }: SkillItemBadgeProps) {
	const resolvedIcon =
		item.icon ??
		(item.code
			? "mingcute:code-line"
			: item.url
				? "mingcute:world-line"
				: null);

	return (
		<Badge
			variant="secondary"
			className={cn(
				"cv-skill-sticker h-auto shrink-0 gap-2 whitespace-nowrap rounded-full px-3 py-1.5 font-medium text-base text-foreground/90 transition-all duration-200 hover:-translate-y-0.5 hover:text-foreground",
				item.code
					? "font-mono"
					: item.fontFamily === "serif"
						? "cv-locale-serif"
						: "cv-locale-sans",
			)}
		>
			{resolvedIcon ? (
				<Icon
					icon={resolvedIcon}
					className="h-3.5 w-3.5 shrink-0"
					aria-hidden="true"
				/>
			) : null}
			<span>{item.text}</span>
		</Badge>
	);
}

export function SkillItemBadge({ item }: SkillItemBadgeProps) {
	const trigger = item.url ? (
		<a
			href={item.url}
			target="_blank"
			rel="noreferrer"
			className="inline-flex shrink-0 whitespace-nowrap no-underline visited:no-underline hover:no-underline focus-visible:no-underline"
		>
			<SkillBadgeContent item={item} />
		</a>
	) : (
		<span className="inline-flex shrink-0 whitespace-nowrap">
			<SkillBadgeContent item={item} />
		</span>
	);

	if (!item.description) {
		return trigger;
	}

	return (
		<Tooltip delayDuration={120}>
			<TooltipTrigger asChild>{trigger}</TooltipTrigger>
			<TooltipContent
				side="top"
				className="cv-locale-sans w-72 leading-relaxed"
			>
				<p className="cv-locale-sans">{item.description}</p>
			</TooltipContent>
		</Tooltip>
	);
}
