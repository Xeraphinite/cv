"use client";

import { useTranslations } from "next-intl";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Icon, type IconifyIcon } from "@/components/ui/icon";
import { LinkPreview } from "@/components/ui/link-preview";
import { PaperTextureImage } from "@/components/ui/paper-texture-image";
import {
	decodeEmailFromClient,
	encodeEmailForClient,
	toObfuscatedMailtoHref,
} from "@/lib/email-obfuscation";
import type { CVData, SocialProfileData } from "@/lib/types/cv";
import { cn } from "@/lib/utils";

const quillPenLineIcon: IconifyIcon = {
	body: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" d="M5.93 16.865s6.189.174 9.899-3.536c.988-.988 1.7-2.152 2.214-3.328c.294-.673.523-1.35.7-2l.181-.702M5.93 16.865s.533-5.483 4.243-9.193c3.668-3.668 9.069-4.23 9.19-4.242q.004 0 .005.004c.066.095 1.091 1.63-.187 3.567a2 2 0 0 1-.256.298M5.93 16.865S5.5 20 5.5 21M14 10c1.349-.45 3.965-1.767 4.924-2.702"/>',
	width: 24,
	height: 24,
};

const quillPenFillIcon: IconifyIcon = {
	body: '<path fill="currentColor" d="M19.262 2.435a1.01 1.01 0 0 1 .944.454c.94 1.412.768 3.478-.285 4.795l-.002-.001c-.264.342-.647.657-1.012.919c-.439.316-.962.636-1.499.933c-.443.246-.91.484-1.363.699c.916.043 1.972.018 3.039-.137q-.06.151-.125.304c-.552 1.263-1.328 2.54-2.424 3.635c-2.05 2.05-4.74 2.992-6.843 3.431c-1.175.246-2.199.34-2.882.377l-.102.831c-.11.927-.17 1.898-.208 2.325c-.047.54-.448 1-1 1a1 1 0 0 1-1-1c0-.571.117-1.669.222-2.56c.204-1.731.445-3.426.986-5.09c.625-1.92 1.75-4.379 3.757-6.385c3.933-3.933 9.649-4.515 9.797-4.53"/>',
	width: 24,
	height: 24,
};

const socialPlatforms = [
	{
		key: "email",
		iconLine: "mingcute:mail-line",
		iconFill: "mingcute:mail-fill",
		getHref: (value: string) => toObfuscatedMailtoHref(value),
		getLabel: (value: string) => value,
		title: "Email",
		external: false,
	},
	{
		key: "github",
		iconLine: "mingcute:github-line",
		iconFill: "mingcute:github-fill",
		getHref: (value: string) => value,
		getLabel: (value: string) => value.split("/").pop() || "GitHub",
		title: "GitHub",
		external: true,
	},
	{
		key: "wechat",
		iconLine: "mingcute:wechat-line",
		iconFill: "mingcute:wechat-fill",
		getHref: (_value: string) => "#",
		getLabel: (value: string) => value,
		title: "WeChat",
		external: false,
	},
	{
		key: "website",
		iconLine: "mingcute:world-line",
		iconFill: "mingcute:world-fill",
		getHref: (value: string) => value,
		getLabel: (value: string) => {
			try {
				return new URL(value).hostname.replace(/^www\./, "");
			} catch {
				return value.replace(/^https?:\/\/(www\.)?/, "");
			}
		},
		title: "Website",
		external: true,
	},
	{
		key: "writing",
		iconLine: quillPenLineIcon,
		iconFill: quillPenFillIcon,
		getHref: (value: string) => value,
		getLabel: (_value: string) => "Writing",
		title: "Writing",
		external: true,
	},
	{
		key: "googleScholar",
		iconLine: "academicons:google-scholar",
		iconFill: "academicons:google-scholar",
		getHref: (value: string) => value,
		getLabel: (_value: string) => "Google Scholar",
		title: "Google Scholar",
		external: true,
	},
	{
		key: "orcid",
		iconLine: "academicons:orcid",
		iconFill: "academicons:orcid",
		getHref: (value: string) => value,
		getLabel: (_value: string) => "ORCID",
		title: "ORCID",
		external: true,
	},
	{
		key: "bluesky",
		iconLine: "mingcute:bluesky-social-line",
		iconFill: "mingcute:bluesky-social-fill",
		getHref: (value: string) => value,
		getLabel: (_value: string) => "Bluesky",
		title: "Bluesky",
		external: true,
	},
] as const;

type Platform = (typeof socialPlatforms)[number]["key"];

interface Contact {
	platform: Platform;
	/** Where it leads. WeChat has no page. */
	href?: string;
	value: string;
	iconLine: string | IconifyIcon;
	icon: string | IconifyIcon;
	title: string;
	label: string;
	action: string;
	external: boolean;
	avatar: string;
	profileName: string;
	socialProfiles?: SocialProfileData;
}

const ContactsContext = createContext<Contact[]>([]);

/** The contacts of the page, for the sidebar and for the links in the text. */
export function useContacts() {
	return useContext(ContactsContext);
}

export function ContactsProvider({
	hero,
	socialProfiles,
	children,
}: {
	hero: CVData["hero"];
	socialProfiles?: SocialProfileData;
	children: ReactNode;
}) {
	const t = useTranslations();
	const [profiles, setProfiles] = useState(socialProfiles);

	useEffect(() => {
		const controller = new AbortController();

		fetch("/api/social-profiles", {
			signal: controller.signal,
			priority: "low",
		})
			.then((response) => {
				if (!response.ok) throw new Error("Profile refresh failed");
				return response.json() as Promise<SocialProfileData>;
			})
			.then(setProfiles)
			.catch(() => {
				// The verified server-rendered snapshot remains visible.
			});

		return () => controller.abort();
	}, []);

	const contacts = useMemo(
		() =>
			socialPlatforms.flatMap((platform): Contact[] => {
				const { key, title, external } = platform;
				const value = hero.social[key];
				if (!value) return [];

				const writing = key === "writing" ? t("content.writing") : undefined;

				return [
					{
						platform: key,
						href: key === "wechat" ? undefined : platform.getHref(value),
						value,
						iconLine: platform.iconLine,
						icon: platform.iconFill,
						title: writing ?? title,
						label: writing ?? platform.getLabel(value),
						action: t(`tooltips.hero.${key}`),
						external,
						avatar: hero.avatar || "/images/placeholders/placeholder-user.jpg",
						profileName: hero.enName || hero.name,
						socialProfiles: profiles,
					},
				];
			}),
		[hero, profiles, t],
	);

	return (
		<ContactsContext.Provider value={contacts}>
			{children}
		</ContactsContext.Provider>
	);
}

export function ObfuscatedEmailLabel({ email }: { email: string }) {
	const encoded = useMemo(() => encodeEmailForClient(email), [email]);
	const [decoded, setDecoded] = useState("");

	useEffect(() => {
		setDecoded(decodeEmailFromClient(encoded));
	}, [encoded]);

	return <>{decoded || "\u00a0"}</>;
}

function ContactCardArrow({ external }: { external: boolean }) {
	return (
		<Icon
			icon={
				external ? "mingcute:arrow-right-up-fill" : "mingcute:arrow-right-line"
			}
			className="h-4 w-4 shrink-0"
			aria-hidden="true"
		/>
	);
}

export function LinkCard({
	icon,
	title,
	subtitle,
	action,
	children,
}: {
	icon: string | IconifyIcon;
	title: string;
	subtitle: string;
	action: string;
	children: ReactNode;
}) {
	return (
		<div className="cv-link-card">
			<div className="cv-link-card-header">
				<div className="cv-link-card-icon">
					<Icon icon={icon} className="h-5 w-5" aria-hidden="true" />
				</div>
				<div>
					<strong>{title}</strong>
					<span>{subtitle}</span>
				</div>
			</div>
			<div className="cv-link-card-footer">
				<span>{action}</span>
				{children}
			</div>
		</div>
	);
}

function ContactCardContent({ contact }: { contact: Contact }) {
	const { platform, icon, title, label, value, action, external } = contact;
	const { avatar, profileName, socialProfiles } = contact;

	if (platform === "email") {
		return (
			<div className="cv-email-envelope">
				<div className="cv-email-envelope-flap" aria-hidden="true" />
				<div className="cv-email-envelope-return">
					<span>FROM</span>
					{profileName}
					<br />
					CURRICULUM VITAE
				</div>
				<div className="cv-email-envelope-stamps" aria-hidden="true">
					<div className="cv-email-envelope-stamp cv-email-envelope-stamp-portrait">
						<PaperTextureImage
							src={avatar}
							alt=""
							sizes="32px"
							className="h-8 w-8"
						/>
						<span>CV MAIL</span>
					</div>
					<div className="cv-email-envelope-stamp cv-email-envelope-stamp-mark">
						<span className="cv-email-envelope-stamp-star">✦</span>
						<span>POST</span>
					</div>
				</div>
				<div className="cv-email-envelope-postmark" aria-hidden="true" />
				<div className="cv-email-envelope-address">
					<span>TO</span>
					<ObfuscatedEmailLabel email={value} />
				</div>
			</div>
		);
	}

	if (platform === "github") {
		const github = socialProfiles?.github;
		const contributionLevels = github?.contributionLevels ?? [];

		return (
			<div className="cv-github-card-body">
				<div className="cv-github-card-heading">
					<strong>@{github?.login || label}</strong>
					{github?.bio ? <span>{github.bio}</span> : null}
				</div>
				<div className="cv-github-contributions" aria-hidden="true">
					{Array.from({ length: 25 }, (_, columnIndex) => (
						<span key={`github-column-${columnIndex}`}>
							{contributionLevels
								.slice(columnIndex * 7, columnIndex * 7 + 7)
								.map((level, rowIndex) => (
									<i
										key={`github-cell-${columnIndex}-${rowIndex}`}
										data-level={level}
									/>
								))}
						</span>
					))}
				</div>
				<div className="cv-github-card-footer">
					<span>
						<strong>{github?.contributions.toLocaleString() || "—"}</strong>
						<span>contributions</span>
						<strong className="ml-2">
							{github?.followers.toLocaleString() || "—"}
						</strong>
						<span>followers</span>
					</span>
					<Icon icon={icon} className="h-4 w-4" aria-hidden="true" />
				</div>
			</div>
		);
	}

	if (platform === "googleScholar") {
		const scholar = socialProfiles?.googleScholar;
		const maxYearlyCitations = Math.max(
			1,
			...(scholar?.citationsByYear.map(({ citations }) => citations) ?? []),
		);

		return (
			<div className="cv-scholar-card-body">
				<div className="cv-scholar-card-header">
					<div className="cv-scholar-card-icon">
						<Icon icon={icon} className="h-5 w-5" aria-hidden="true" />
					</div>
					<div>
						<strong>{scholar?.name || profileName}</strong>
						<span>{title}</span>
					</div>
				</div>
				<div className="cv-scholar-card-profile">
					<span>{scholar?.affiliation || "Google Scholar"}</span>
					{scholar?.interests.length ? (
						<small>{scholar.interests.join(", ")}</small>
					) : null}
				</div>
				<div className="cv-scholar-card-metrics">
					<div
						className="cv-scholar-citation-chart"
						role="img"
						aria-label={
							scholar?.citationsByYear
								.map(({ year, citations }) => `${year}: ${citations} citations`)
								.join(", ") || "Citations by year"
						}
					>
						{scholar?.citationsByYear.map(({ year, citations }) => (
							<span
								key={year}
								title={`${year}: ${citations} citations`}
								aria-hidden="true"
							>
								<i
									style={{
										height: `${Math.max(8, (citations / maxYearlyCitations) * 100)}%`,
									}}
								/>
								<small>{year}</small>
							</span>
						))}
					</div>
					<div>
						<span>
							<strong>{scholar?.citations.toLocaleString() || "—"}</strong>{" "}
							citations
						</span>
						<span>
							<strong>{scholar?.hIndex.toLocaleString() || "—"}</strong> h-index
						</span>
						<span>
							<strong>{scholar?.i10Index.toLocaleString() || "—"}</strong>{" "}
							i10-index
						</span>
					</div>
				</div>
				<div className="cv-scholar-card-footer">
					<span>{action}</span>
					<ContactCardArrow external={external} />
				</div>
			</div>
		);
	}

	if (platform === "bluesky" || platform === "wechat") {
		const bluesky =
			platform === "bluesky" ? socialProfiles?.bluesky : undefined;
		const handle =
			platform === "bluesky"
				? `@${bluesky?.handle || value.split("/").filter(Boolean).pop() || label}`
				: label;
		return (
			<div className="cv-social-card-body">
				<div className="cv-social-card-header">
					<PaperTextureImage
						src={bluesky?.avatarUrl || avatar}
						alt=""
						sizes="40px"
						unoptimized={Boolean(bluesky?.avatarUrl)}
						fallbackSrc={avatar}
						className="cv-social-card-avatar"
					/>
					<div className="cv-social-card-names">
						<strong>{bluesky?.displayName || profileName}</strong>
						<span>{handle}</span>
					</div>
					<Icon icon={icon} className="h-4 w-4" aria-hidden="true" />
				</div>
				{bluesky?.description ? <p>{bluesky.description}</p> : null}
				<div className="cv-social-card-footer">
					{typeof bluesky?.followersCount === "number" ? (
						<span>
							<strong>{bluesky.followersCount.toLocaleString()}</strong>{" "}
							followers
							{typeof bluesky.postsCount === "number" && (
								<span className="ml-3">
									{bluesky.postsCount.toLocaleString()} posts
								</span>
							)}
						</span>
					) : (
						<span>{action}</span>
					)}
					<ContactCardArrow external={external} />
				</div>
			</div>
		);
	}

	if (platform === "writing") {
		let hostname = value.replace(/^https?:\/\//, "").replace(/\/$/, "");
		try {
			hostname = new URL(value).hostname.replace(/^www\./, "");
		} catch {
			// Keep the readable fallback derived from the supplied URL.
		}

		return (
			<LinkCard icon={icon} title={label} subtitle={hostname} action={action}>
				<ContactCardArrow external={external} />
			</LinkCard>
		);
	}

	return (
		<div className="cv-link-preview-card">
			<div className="cv-link-preview-site">
				<Icon icon={icon} className="h-3.5 w-3.5" aria-hidden="true" />
				<span>{label}</span>
			</div>
			<strong>{profileName}</strong>
			<p>{title}</p>
			<div className="cv-link-preview-footer">
				<span>{action}</span>
				<ContactCardArrow external={external} />
			</div>
		</div>
	);
}

const cardClassNames: Partial<Record<Platform, string>> = {
	email: "cv-contact-card-email",
	github: "cv-contact-card-github",
	googleScholar: "cv-contact-card-scholar",
	writing: "cv-contact-card-writing",
	bluesky: "cv-contact-card-social",
	wechat: "cv-contact-card-social",
};

export function ContactHoverCard({
	contact,
	side,
	children,
}: {
	contact: Contact;
	side: "top" | "bottom";
	children: ReactNode;
}) {
	const { platform, href, external, action } = contact;

	return (
		<HoverCard openDelay={140} closeDelay={100}>
			<HoverCardTrigger asChild>{children}</HoverCardTrigger>
			<HoverCardContent
				side={side}
				align="start"
				sideOffset={10}
				collisionPadding={16}
				className={cn(
					"cv-contact-card",
					cardClassNames[platform] ?? "cv-contact-card-link",
				)}
				link={
					href
						? {
								href,
								external,
								// The other cards end with their own line for the action.
								label:
									platform === "email" || platform === "github"
										? action
										: undefined,
							}
						: undefined
				}
			>
				<ContactCardContent contact={contact} />
			</HoverCardContent>
		</HoverCard>
	);
}

/** Gives a link in the text the card that the same contact has in the sidebar. */
export function ContactPreview({
	href,
	children,
}: {
	href?: string;
	children: ReactNode;
}) {
	const contact = useContacts().find(({ platform, value }) =>
		platform === "email" ? href === `mailto:${value}` : href === value,
	);

	return contact ? (
		<ContactHoverCard contact={contact} side="bottom">
			{children}
		</ContactHoverCard>
	) : (
		<LinkPreview href={href}>{children}</LinkPreview>
	);
}
