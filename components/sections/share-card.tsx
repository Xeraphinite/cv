"use client";

import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { useContacts } from "@/components/sections/contact-card";
import { FillIcon } from "@/components/ui/fill-icon";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { CVData } from "@/lib/types/cv";

const loadDialog = () => import("@/components/sections/name-card-dialog");
const NameCardDialog = dynamic(loadDialog, { ssr: false });

/** Hands over the owner's name card. Its code comes with the first interest. */
export function ShareCard({ hero }: { hero: CVData["hero"] }) {
	const t = useTranslations("card");
	const contacts = useContacts();
	const valueOf = (name: string) =>
		contacts.find(({ platform }) => platform === name)?.value ?? "";
	const button = useRef<HTMLButtonElement>(null);
	const [open, setOpen] = useState(false);
	const [wasOpened, setWasOpened] = useState(false);

	return (
		<>
			<Tooltip>
				<TooltipTrigger asChild>
					<button
						ref={button}
						type="button"
						className="cv-contact-link group self-start"
						aria-haspopup="dialog"
						data-sound="page"
						onPointerEnter={() => void loadDialog()}
						onFocus={() => void loadDialog()}
						onClick={() => {
							setWasOpened(true);
							setOpen(true);
						}}
					>
						<FillIcon line="mingcute:idcard-line" fill="mingcute:idcard-fill" />
						{t("share")}
					</button>
				</TooltipTrigger>
				<TooltipContent side="top" align="start">
					<span>{t("note")}</span>
				</TooltipContent>
			</Tooltip>
			{wasOpened ? (
				<NameCardDialog
					hero={hero}
					contact={{
						email: valueOf("email"),
						github: valueOf("github").replace(/^.*github\.com\//, ""),
					}}
					open={open}
					onOpenChange={setOpen}
					onClosed={() => button.current?.focus({ preventScroll: true })}
				/>
			) : null}
		</>
	);
}
