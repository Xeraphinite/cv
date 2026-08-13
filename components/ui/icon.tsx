import type { SVGProps } from "react";
import { localIcons } from "@/components/ui/local-icons.generated";

export interface IconifyIcon {
	body: string;
	height?: number;
	left?: number;
	top?: number;
	width?: number;
}

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
	icon: IconifyIcon | string;
}

const fallbackIcon = localIcons["mingcute:question-line"];

/**
 * Renders bundled Iconify data so icons never require a browser-side API call.
 */
export function Icon({ icon, ...props }: IconProps) {
	const resolvedIcon: IconifyIcon | undefined =
		typeof icon === "string" ? localIcons[icon] : icon;
	const data = resolvedIcon ?? fallbackIcon;
	const width = data.width ?? 16;
	const height = data.height ?? 16;

	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="1em"
			height="1em"
			viewBox={`${data.left ?? 0} ${data.top ?? 0} ${width} ${height}`}
			aria-hidden="true"
			focusable="false"
			{...props}
			dangerouslySetInnerHTML={{ __html: data.body }}
		/>
	);
}
