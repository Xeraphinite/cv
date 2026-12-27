/** The faces of the keycap in the browser tab. */
const faces = {
	awake: "/icon.svg",
	asleep: "/icon-asleep.svg",
	seraph: "/icon-seraph.svg",
};

export function showSiteIcon(face: keyof typeof faces) {
	document
		.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]')
		?.setAttribute("href", faces[face]);
}
