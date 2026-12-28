/** A short knock in the hand, on devices whose browser can give one. */
export function knock(pattern: number | number[] = 8) {
	if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern);
}
