"use client";

import {
	ThemeProvider as NextThemesProvider,
	type ThemeProviderProps,
} from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function ThemeProvider({ scriptProps, ...props }: ThemeProviderProps) {
	// Only the initial document needs the theme script before first paint.
	// On client navigation next-themes applies the theme through its effects.
	const isClient = useSyncExternalStore(
		subscribe,
		() => true,
		() => false,
	);

	return (
		<NextThemesProvider
			{...props}
			scriptProps={
				isClient ? { ...scriptProps, type: "text/plain" } : scriptProps
			}
		/>
	);
}
