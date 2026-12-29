import { flushSync } from "react-dom";

let turn = 0;

/**
 * Lets every piece glide to where it goes, when something new needs room. What
 * it returns is over as soon as the change is on the page.
 */
export async function rearrange(
	change: () => void,
	where: "wall" | "desk" = "wall",
) {
	const now = () => flushSync(change);
	if (
		!document.startViewTransition ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches
	) {
		now();
		return;
	}
	const mine = ++turn;
	const root = document.documentElement;
	root.dataset.moving = where;
	const { finished, updateCallbackDone } = document.startViewTransition(now);
	void finished.finally(() => {
		// A later one ends this one early, and still needs the mark.
		if (mine === turn) delete root.dataset.moving;
	});
	await updateCallbackDone;
}
