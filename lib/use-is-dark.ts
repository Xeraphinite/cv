import { useSyncExternalStore } from "react";

const watch = (notify: () => void) => {
	const observer = new MutationObserver(notify);
	observer.observe(document.documentElement, {
		attributeFilter: ["class"],
	});
	return () => observer.disconnect();
};

/** For what is painted on a canvas and cannot follow the theme by itself. */
export const useIsDark = () =>
	useSyncExternalStore(
		watch,
		() => document.documentElement.classList.contains("dark"),
		() => false,
	);
