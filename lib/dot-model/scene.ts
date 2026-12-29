import type { Frame, Vec } from "./render";

/**
 * What a scene shows depends on two numbers. `progress` follows the pointer
 * from 0 to 1 and back. `clock` counts seconds while the scene is running.
 * A scene with a key gets a third one, `touch`: what a finger does to it.
 */
export interface Scene {
	/** The model turns around the vertical line through this point. */
	center: Vec;
	frame: (progress: number, clock: number, touch?: Touch) => Frame;
	/** Seconds after which `clock` may stop with the picture at rest. */
	period: number;
	/** The progress at which it needs the most room. Its size is taken there. */
	widest?: number;
	/** Restart on every visit and always play to the end. */
	once?: boolean;
	/** It goes down under a finger, and turning it lets it go. */
	isKey?: boolean;
	/** For a block with something to read on each side. */
	sides?: {
		/** They stand around it at equal angles, counted to the right. */
		count: number;
		/** The side that is turned to the front while the clock runs. */
		at: (clock: number) => number;
	};
}

export interface Touch {
	/** 1 while it is held down. It springs back to 0, and a little over it. */
	down: number;
	/** The share of a second since it was let go, or 1 at rest. */
	since: number;
}

/** Bare paper in any light. */
export const paper = -0.45;
export const white = 0;
export const grey = 0.24;
export const black = 0.72;
/** Printed without a single white dot, for eyes and other marks. */
export const solid = 2;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
/** The share of a span that has passed, eased at both ends. */
export const during = (t: number, from: number, to: number) =>
	smooth((t - from) / (to - from));

export function roundedRectangle(
	halfWidth: number,
	halfHeight: number,
	corner: number,
) {
	return [0, 1, 2, 3].flatMap((side) =>
		[0, 1, 2, 3, 4].map((step): [number, number] => {
			const angle = ((side + step / 4) * Math.PI) / 2;
			const x = (halfWidth - corner) * (side === 0 || side === 3 ? 1 : -1);
			const y = (halfHeight - corner) * (side < 2 ? 1 : -1);
			return [x + Math.cos(angle) * corner, y + Math.sin(angle) * corner];
		}),
	);
}
