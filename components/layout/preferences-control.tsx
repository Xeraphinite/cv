"use client";

import { FillIcon } from "@/components/ui/fill-icon";
import { Icon } from "@/components/ui/icon";
import clsx from "clsx";
import type { PrefetchKind } from "next/dist/client/components/router-reducer/router-reducer-types";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect, useState, useTransition } from "react";
import { useSoundPreferences } from "@/components/sound-provider";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { type Locale, localeFlags, localeLabels, locales } from "@/i18n";
import { createLocalizedPath } from "@/lib/i18n-utils";
import { fadeTheme } from "@/lib/fade-theme";

const themeOptions = [
	{
		value: "light",
		labelKey: "footer.themeOptions.light",
		icon: "mingcute:sun-line",
	},
	{
		value: "system",
		labelKey: "footer.themeOptions.system",
		icon: "mingcute:computer-line",
	},
	{
		value: "dark",
		labelKey: "footer.themeOptions.dark",
		icon: "mingcute:moon-line",
	},
] as const;

const optionClassName =
	"cv-press cv-locale-sans flex min-h-9 min-w-max flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1";

interface PreferenceOptionProps {
	active: boolean;
	children: React.ReactNode;
	disabled?: boolean;
	onClick: () => void;
}

function PreferenceOption({
	active,
	children,
	disabled = false,
	onClick,
}: PreferenceOptionProps) {
	return (
		<button
			type="button"
			aria-pressed={active}
			className={clsx(
				optionClassName,
				active
					? "bg-background text-foreground shadow-sm"
					: "text-foreground/80 hover:text-foreground",
			)}
			data-sound="toggle"
			disabled={disabled}
			onClick={onClick}
		>
			{children}
		</button>
	);
}

export function PreferencesControl() {
	const t = useTranslations();
	const pathname = usePathname();
	const router = useRouter();
	const currentLocale = useLocale();
	const { theme, setTheme } = useTheme();
	const { soundEnabled, setSoundEnabled } = useSoundPreferences();
	const [mounted, setMounted] = useState(false);
	const [isPending, startTransition] = useTransition();

	useEffect(() => {
		setMounted(true);
	}, []);

	const activeTheme = mounted ? (theme ?? "system") : "system";
	const preferencesLabel = t("footer.preferences");

	const handleLocaleChange = (locale: Locale) => {
		if (locale === currentLocale) return;
		startTransition(() => {
			router.push(createLocalizedPath(pathname, locale));
		});
	};

	/** The other languages are fetched as soon as somebody may choose one. */
	const fetchLocales = (isOpen: boolean) => {
		if (!isOpen) return;
		for (const locale of locales) {
			if (locale !== currentLocale)
				router.prefetch(createLocalizedPath(pathname, locale), {
					kind: "full" as PrefetchKind,
				});
		}
	};

	return (
		<Popover onOpenChange={fetchLocales}>
			<Tooltip>
				<TooltipTrigger asChild>
					<PopoverTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							className="cv-press cv-label cv-locale-sans group h-7 shrink-0 gap-1.5 rounded-xl px-2 font-normal text-sm hover:bg-muted/50 [&_svg]:size-full"
							aria-label={t("tooltips.footer.preferences")}
						>
							<FillIcon
								line="mingcute:settings-3-line"
								fill="mingcute:settings-3-fill"
								className="h-3.5 w-3.5"
							/>
							<span>{preferencesLabel}</span>
						</Button>
					</PopoverTrigger>
				</TooltipTrigger>
				<TooltipContent side="top" className="max-w-[calc(100vw-2rem)]">
					<span>{t("tooltips.footer.preferences")}</span>
				</TooltipContent>
			</Tooltip>

			<PopoverContent
				align="end"
				collisionPadding={12}
				aria-label={preferencesLabel}
				className="cv-locale-sans max-h-[var(--radix-popover-content-available-height)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl bg-white/95 p-3 shadow-xl backdrop-blur-md max-[319px]:p-2 dark:bg-zinc-900/95"
				side="top"
				sideOffset={8}
			>
				<div className="space-y-3">
					<div className="space-y-1.5">
						<div className="cv-label flex items-center gap-1.5 px-0.5 text-foreground/80 text-sm">
							<Icon icon="mingcute:translate-2-line" className="h-3.5 w-3.5" />
							<span>{t("common.language")}</span>
						</div>
						<div
							aria-label={t("common.language")}
							className="flex gap-1 rounded-xl bg-muted/70 p-1"
							role="group"
						>
							{locales.map((locale) => (
								<PreferenceOption
									key={locale}
									active={currentLocale === locale}
									disabled={isPending}
									onClick={() => handleLocaleChange(locale)}
								>
									<Icon
										icon={localeFlags[locale]}
										className="cv-flag h-3.5 w-3.5"
									/>
									<span>{localeLabels[locale]}</span>
								</PreferenceOption>
							))}
						</div>
					</div>

					<div className="space-y-1.5">
						<div className="cv-label flex items-center gap-1.5 px-0.5 text-foreground/80 text-sm">
							<Icon icon="mingcute:palette-line" className="h-3.5 w-3.5" />
							<span>{t("footer.appearance")}</span>
						</div>
						<div
							aria-label={t("footer.appearance")}
							className="flex gap-1 rounded-xl bg-muted/70 p-1"
							role="group"
						>
							{themeOptions.map((option) => (
								<PreferenceOption
									key={option.value}
									active={activeTheme === option.value}
									disabled={!mounted}
									onClick={() => fadeTheme(() => setTheme(option.value))}
								>
									<Icon icon={option.icon} className="h-3.5 w-3.5" />
									<span>{t(option.labelKey)}</span>
								</PreferenceOption>
							))}
						</div>
					</div>

					<div className="space-y-1.5">
						<div className="cv-label flex items-center gap-1.5 px-0.5 text-foreground/80 text-sm">
							<Icon icon="mingcute:volume-line" className="h-3.5 w-3.5" />
							<span>{t("footer.sound")}</span>
						</div>
						<div
							aria-label={t("footer.sound")}
							className="flex gap-1 rounded-xl bg-muted/70 p-1"
							role="group"
						>
							<PreferenceOption
								active={soundEnabled}
								onClick={() => setSoundEnabled(true)}
							>
								<Icon icon="mingcute:volume-line" className="h-3.5 w-3.5" />
								<span>{t("footer.soundOptions.on")}</span>
							</PreferenceOption>
							<PreferenceOption
								active={!soundEnabled}
								onClick={() => setSoundEnabled(false)}
							>
								<Icon
									icon="mingcute:volume-mute-line"
									className="h-3.5 w-3.5"
								/>
								<span>{t("footer.soundOptions.off")}</span>
							</PreferenceOption>
						</div>
					</div>
				</div>
			</PopoverContent>
		</Popover>
	);
}
