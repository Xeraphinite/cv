import { play, type SoundName } from "cuelume";

/**
 * Plays a cue for something the visitor did not press, such as a name under the
 * pointer. Browsers stay silent until the first press on a page, and a cue asked
 * for before it would be played late, so it is left out.
 */
export function playSoftly(name: SoundName, volume = 0.4) {
	if (navigator.userActivation?.hasBeenActive) play(name, { volume });
}
