import { photoCaptionGlyphs } from "./photo-caption-glyphs";

/** A few words written across a photo with a white paint marker. */
export function PhotoCaption({
	text,
	locale,
}: {
	text: string;
	locale?: string;
}) {
	const { viewBox, d } =
		photoCaptionGlyphs[
			locale && Object.hasOwn(photoCaptionGlyphs, locale)
				? (locale as keyof typeof photoCaptionGlyphs)
				: "en"
		];

	return (
		<figcaption>
			<span className="sr-only">{text}</span>
			<svg
				className="cv-photo-caption"
				viewBox={viewBox}
				data-locale={locale}
				aria-hidden="true"
			>
				<path d={d} />
			</svg>
		</figcaption>
	);
}
