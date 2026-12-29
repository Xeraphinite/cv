import { play, type SoundName } from "cuelume";
import { gainNow } from "./volume";

/**
 * How far each cue is turned up. As they come, the loudest is 30 dB louder than
 * the quietest, so these bring them all to about -46 dB: K-weighted, over their
 * loudest tenth of a second. The pen, and the name that is spoken, are set for
 * the same ear (see `pen-sound.ts` and `public/audio/README.txt`).
 */
const LEVELS: Partial<Record<SoundName, number>> = {
	press: 0.52,
	toggle: 0.49,
	tick: 0.42,
	release: 0.35,
	page: 0.22,
	error: 0.2,
	ready: 0.1,
	sparkle: 0.09,
	droplet: 0.07,
	success: 0.07,
};
const OTHER = 0.1;

/**
 * Safari only. All sounds of the site are short, so they mix with the music or
 * the film that plays elsewhere on the phone and never stop it. A phone that is
 * set to silent stays silent.
 */
export function mixWithOthers() {
	const { audioSession } = navigator as Navigator & {
		audioSession?: { type: string };
	};
	if (audioSession) audioSession.type = "ambient";
}

/**
 * The first speaker of a page takes a tenth of a second to open, and nothing can
 * move in that time. So one is opened and closed at rest, and the one that the
 * first press opens is there at once. Safari may hold it against the page.
 */
export function warmSpeaker() {
	if (gainNow() && !("audioSession" in navigator))
		void new AudioContext().close();
}

/** Plays a cue as loud as all the others, and as loud as the visitor wants. */
export const playCue = (name: SoundName, share = 1) =>
	play(name, { volume: share * gainNow() * (LEVELS[name] ?? OTHER) });

/**
 * Plays a cue for something the visitor did not press, such as a name under the
 * pointer, at half the loudness. Browsers stay silent until the first press on a
 * page, and a cue asked for before it would be played late, so it is left out.
 */
export function playSoftly(name: SoundName) {
	if (navigator.userActivation?.hasBeenActive) playCue(name, 0.5);
}
