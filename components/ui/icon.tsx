"use client";

import {
	addCollection,
	Icon as OfflineIcon,
	type IconProps,
} from "@iconify/react/offline";
import { useId } from "react";
import collections from "@/lib/icons.generated.json";

export type { IconifyIcon } from "@iconify/react/offline";

// Register the same local subset before the first render on server and client.
for (const collection of Object.values(collections)) addCollection(collection);

export function Icon(props: IconProps) {
	// SVG definitions such as GitHub's <use> need stable IDs across hydration.
	const id = useId();
	return <OfflineIcon id={id} {...props} />;
}
