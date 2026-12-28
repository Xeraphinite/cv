export interface Light {
	x: number;
	y: number;
}

/** The time to go back home, in milliseconds. */
const HOME_MS = 600;

/**
 * A light that follows the pointer over `face` and then goes back home. `draw`
 * runs at most once in a frame. Places are in units of a card `width` wide.
 */
export function followLight(
	face: HTMLElement,
	width: number,
	home: Light,
	draw: (light: Light) => void,
	signal: AbortSignal,
) {
	const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
	const light = { ...home };
	let request = 0;
	/** Where it left the pointer, and when. */
	let leaving: { from: Light; since: number } | undefined;

	const step = (now: number) => {
		request = 0;
		if (leaving) {
			const { from, since } = leaving;
			const share = calm.matches ? 1 : Math.min(1, (now - since) / HOME_MS);
			const eased = 1 - (1 - Math.max(0, share)) ** 3;
			light.x = from.x + (home.x - from.x) * eased;
			light.y = from.y + (home.y - from.y) * eased;
			if (share === 1) leaving = undefined;
		}
		draw(light);
		if (leaving) ask();
	};
	const ask = () => {
		request ||= requestAnimationFrame(step);
	};

	const follow = (event: PointerEvent) => {
		const box = face.getBoundingClientRect();
		leaving = undefined;
		light.x = ((event.clientX - box.left) * width) / box.width;
		light.y = ((event.clientY - box.top) * width) / box.width;
		ask();
	};
	const leave = () => {
		leaving = { from: { ...light }, since: performance.now() };
		ask();
	};
	face.addEventListener("pointerdown", follow, { signal });
	face.addEventListener("pointermove", follow, { signal });
	face.addEventListener("pointerleave", leave, { signal });
	signal.addEventListener("abort", () => cancelAnimationFrame(request));

	return { light, ask };
}
