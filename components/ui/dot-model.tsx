"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { type SceneName, scenes } from "@/lib/dot-model";
import { type Model, mountModel } from "@/lib/dot-model/mount";
import { cn } from "@/lib/utils";

export const isSceneName = (name?: string): name is SceneName =>
	name !== undefined && Object.hasOwn(scenes, name);

interface DotModelProps {
	scene: SceneName;
	/** Play or rest from outside, for example while a word in the text is pointed at. */
	playing?: boolean;
	className?: string;
}

/**
 * A small solid printed in ink dots. Point at it to play, drag to turn it.
 * When `scene` changes, one model dissolves into the next.
 */
export function DotModel({ scene, playing, className }: DotModelProps) {
	const t = useTranslations("models");
	const handle = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	const model = useRef<Model>(undefined);
	const shown = useRef(scene);

	useEffect(() => {
		if (!handle.current || !canvas.current) return;
		model.current = mountModel(
			handle.current,
			canvas.current,
			scenes[shown.current],
		);
		return () => {
			model.current?.remove();
			model.current = undefined;
		};
	}, []);

	useEffect(() => {
		if (shown.current === scene) return;
		shown.current = scene;
		model.current?.show(scenes[scene]);
	}, [scene]);

	useEffect(() => {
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
			className={cn("cv-model", className)}
		>
			<canvas ref={canvas} aria-hidden="true" />
		</div>
	);
}
