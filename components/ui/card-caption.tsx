import { Icon } from "@/components/ui/icon";

/** The line under the picture of a hover card: what it is and where it leads. */
export function CardCaption({
	title,
	detail,
	icon = "mingcute:arrow-right-up-fill",
}: {
	title: string;
	detail?: string;
	/** Use null when the card leads nowhere. */
	icon?: string | null;
}) {
	return (
		<div className="cv-card-caption cv-locale-sans">
			<div>
				<strong>{title}</strong>
				{detail ? <span>{detail}</span> : null}
			</div>
			{icon ? <Icon icon={icon} aria-hidden="true" /> : null}
		</div>
	);
}
