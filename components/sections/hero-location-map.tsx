"use client";

import { Icon } from "@/components/ui/icon";
import {
	Map as InteractiveMap,
	MapMarker,
	MarkerContent,
	MarkerLabel,
} from "@/components/ui/map";

// Center of the 情報科学研究院棟 outline, OpenStreetMap way 163766277 [longitude, latitude].
const MAP_MARKER_COORDINATES: [number, number] = [141.338993, 43.076238];

interface HeroLocationMapProps {
	locationLabel: string;
}

export function HeroLocationMap({ locationLabel }: HeroLocationMapProps) {
	return (
		<section
			className="hero-location-map relative h-36 w-full overflow-hidden"
			aria-label={locationLabel}
		>
			<InteractiveMap
				className="h-full w-full"
				center={MAP_MARKER_COORDINATES}
				zoom={15}
				attributionControl={false}
				dragPan
				dragRotate={false}
				scrollZoom
				doubleClickZoom={false}
				touchZoomRotate
			>
				<MapMarker
					longitude={MAP_MARKER_COORDINATES[0]}
					latitude={MAP_MARKER_COORDINATES[1]}
					anchor="bottom"
				>
					<MarkerContent className="hero-location-pin">
						<span className="hero-location-pin-balloon">
							<Icon
								icon="mingcute:mortarboard-fill"
								className="h-4 w-4"
								aria-hidden="true"
							/>
						</span>
						<MarkerLabel
							position="bottom"
							className="hero-location-pin-label cv-locale-sans"
						>
							{locationLabel}
						</MarkerLabel>
					</MarkerContent>
				</MapMarker>
			</InteractiveMap>
		</section>
	);
}
