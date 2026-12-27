import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** An outline that fills while the `group` around it is hovered or focused. */
export function FillIcon({
	line,
	fill,
	className = "h-4 w-4",
}: {
	line: string;
	fill: string;
	className?: string;
}) {
	return (
		<span
			className={cn("relative inline-block shrink-0", className)}
			aria-hidden="true"
		>
			<Icon
				icon={line}
				className="absolute inset-0 h-full w-full transition-opacity duration-200 group-hover:opacity-0 group-focus-visible:opacity-0"
			/>
			<Icon
				icon={fill}
				className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
			/>
		</span>
	);
}
