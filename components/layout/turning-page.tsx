/// <reference types="react/canary" />
import { type ReactNode, ViewTransition } from "react";

/**
 * Around the whole of a page. When the reader goes to another one, its text goes
 * and the next text rises into the place (`page-out` and `page-in` in
 * globals.css). Nothing else that changes on a page plays this.
 */
export function TurningPage({ children }: { children: ReactNode }) {
	return (
		<ViewTransition default="none" enter="page-in" exit="page-out">
			{children}
		</ViewTransition>
	);
}

/**
 * The left column. On a wide screen it is in the same place on every page, so it
 * fades without a move. On a phone it goes and comes like the text.
 */
export function StandingRail({ children }: { children: ReactNode }) {
	return (
		<ViewTransition name="rail" default="none" share="page-rail">
			{children}
		</ViewTransition>
	);
}

/** The foot of the left column. It is the same on every page and stands still. */
export function StandingFoot({ children }: { children: ReactNode }) {
	return (
		<ViewTransition name="rail-foot" default="none" share="page-foot">
			{children}
		</ViewTransition>
	);
}
