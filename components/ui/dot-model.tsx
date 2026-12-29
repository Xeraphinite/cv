"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import type { SceneName } from "@/lib/dot-model";
import { markNames } from "@/lib/dot-model/marks";
import type { Model } from "@/lib/dot-model/mount";
import { LEFT_OUT_OF_READER } from "@/lib/reader";
import { cn } from "@/lib/utils";

// Check the small registry against the full scene table at type check time.
const drawn: Record<Exclude<SceneName, `mark:${string}`>, true> = {
	keycap: true,
	lamp: true,
	microscope: true,
	assembly: true,
	sketch: true,
	factory: true,
	kick: true,
	laptop: true,
	gpu: true,
	ship: true,
	page: true,
	arcade: true,
	television: true,
	joystick: true,
	popn: true,
	popkun: true,
	guitar: true,
	drums: true,
	decks: true,
	panels: true,
	knobs: true,
	djmax: true,
	ez2on: true,
	tablet: true,
	arcaea: true,
	blocks: true,
	record: true,
	clapper: true,
	kirby: true,
	racer: true,
	parasol: true,
	noodles: true,
	dimsum: true,
	gongfu: true,
	sushi: true,
	bibimbap: true,
	zongzi: true,
	switch2: true,
	otome: true,
	mathis: true,
};
const names = new Set([
	...Object.keys(drawn),
	...markNames.map((name) => `mark:${name}`),
]);

export const isSceneName = (name?: string): name is SceneName =>
	name !== undefined && names.has(name);

interface DotModelProps {
	scene: SceneName;
	/** Play or rest from outside, for example while a word in the text is pointed at. */
	playing?: boolean;
	/** The side of a block that a word in the text asks for. */
	side?: number;
	className?: string;
}

/**
 * A small solid printed in ink dots. Point at it to play, drag to turn it.
 * When `scene` changes, one model dissolves into the next.
 */
export function DotModel({ scene, playing, side, className }: DotModelProps) {
	const t = useTranslations("models");
	const handle = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const model = useRef<Model>(undefined);
	const shown = useRef(scene);
	const requested = useRef(playing);
	const asked = useRef(side);
	const registry = useRef<typeof import("@/lib/dot-model").scenes>(undefined);

	useEffect(() => {
		const target = handle.current;
		const surface = canvas.current;
		if (!target || !surface) return;
		let disposed = false;
		// Start the transfer before the renderer's 400px drawing threshold.
		const near = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				near.disconnect();
				void Promise.all([
					import("@/lib/dot-model"),
					import("@/lib/dot-model/mount"),
				]).then(([{ scenes }, { mountModel }]) => {
					if (disposed) return;
					registry.current = scenes;
					model.current = mountModel(target, surface, scenes[shown.current]);
					target.dataset.ready = "";
					model.current?.face(asked.current);
					if (requested.current || target.matches(":focus-visible, :hover")) {
						model.current?.play(true);
					}
				});
			},
			{ rootMargin: "1200px" },
		);
		near.observe(target);
		return () => {
			disposed = true;
			near.disconnect();
			model.current?.remove();
			model.current = undefined;
			registry.current = undefined;
		};
	}, []);

	useEffect(() => {
		if (shown.current === scene) return;
		shown.current = scene;
		if (registry.current) model.current?.show(registry.current[scene]);
	}, [scene]);

	useEffect(() => {
		asked.current = side;
		model.current?.face(side);
	}, [side]);

	useEffect(() => {
		requested.current = playing;
		if (playing !== undefined) model.current?.play(playing);
	}, [playing]);

	return (
		<div
			ref={handle}
			role="slider"
			tabIndex={0}
			aria-label={
				scene.startsWith("mark:")
					? t("mark", { name: scene.slice(5) })
					: t(scene)
			}
			aria-roledescription={t("role")}
			aria-valuemin={0}
			aria-valuemax={359}
			aria-valuenow={0}
			aria-valuetext="0°"
			className={cn(LEFT_OUT_OF_READER, "cv-model", className)}
		>
			<canvas ref={canvas} aria-hidden="true" />
		</div>
	);
}
