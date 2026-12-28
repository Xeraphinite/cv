"use client";

import {
	type ComponentPropsWithRef,
	useImperativeHandle,
	useRef,
	useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";

const never = () => () => {};
let hasSwitch: boolean | undefined;

/** Safari on a phone or a tablet, the only place where a switch can be felt. */
function canFeelSwitch() {
	hasSwitch ??=
		"switch" in document.createElement("input") &&
		window.matchMedia("(pointer: coarse)").matches;
	return hasSwitch;
}

/**
 * A button that can be felt. Android has `navigator.vibrate` (see `knock`). An
 * iPhone knocks only when a finger moves a real switch, so an unseen one lies
 * on the button and hands the tap on.
 */
export function Press({
	className,
	ref,
	...props
}: ComponentPropsWithRef<"button">) {
	const button = useRef<HTMLButtonElement>(null);
	useImperativeHandle(ref, () => button.current as HTMLButtonElement);
	const isCovered = useSyncExternalStore(never, canFeelSwitch, () => false);

	return (
		<span className={cn("cv-board-press", className)}>
			<button ref={button} type="button" {...props} />
			{isCovered && !props.disabled ? (
				<input
					type="checkbox"
					// React does not know this attribute of WebKit's.
					{...{ switch: "" }}
					tabIndex={-1}
					aria-hidden="true"
					data-sound-ignore
					onClick={() => button.current?.click()}
				/>
			) : null}
		</span>
	);
}
