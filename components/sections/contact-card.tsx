"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { CardCaption } from "@/components/ui/card-caption";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Icon, type IconifyIcon } from "@/components/ui/icon";
import { LinkPreview } from "@/components/ui/link-preview";
import {
	decodeEmailFromClient,
	encodeEmailForClient,
	toObfuscatedMailtoHref,
} from "@/lib/email-obfuscation";
import type { CVData, SocialProfileData } from "@/lib/types/cv";
import {
	quillPenFillIcon,
	quillPenLineIcon,
	scholarFillIcon,
	scholarLineIcon,
} from "./contact-icons";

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
		iconLine: scholarLineIcon,
		iconFill: scholarFillIcon,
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

	return decoded || <span className="cv-awaited" />;
}

/** A person on another site: who, a line about them, some numbers and the way there. */
function ProfileCard({
	avatar,
	name,
	detail,
	bio,
	bioLang,
	action,
	external,
	children,
}: {
	avatar?: ReactNode;
	name: string;
	detail?: string;
	bio?: string;
	/** The bios keep the language they were written in. */
	bioLang?: string;
	action: string;
	external: boolean;
	children?: ReactNode;
}) {
	return (
		<div className="cv-profile-card cv-locale-sans">
			<div className="cv-profile-card-head">
				{avatar}
				<div>
					<strong>{name}</strong>
					{detail ? <span>{detail}</span> : null}
				</div>
			</div>
			{bio ? <p lang={bioLang}>{bio}</p> : null}
			{children}
			<div className="cv-profile-card-action">
				<span>{action}</span>
				{external ? (
					<Icon icon="mingcute:arrow-right-up-fill" aria-hidden="true" />
				) : null}
			</div>
		</div>
	);
}

/** A plain picture: the shader of the paper takes longer to start than a card may. */
function ProfileAvatar({ src, fallback }: { src?: string; fallback: string }) {
	const [hasFailed, setHasFailed] = useState(false);
	const own = hasFailed ? undefined : src;
	return (
		<Image
			src={own || fallback}
			alt=""
			width={40}
			height={40}
			unoptimized={Boolean(own)}
			onError={() => setHasFailed(true)}
			className="cv-profile-card-avatar"
		/>
	);
}

function ProfileStats({ stats }: { stats: [string, number | undefined][] }) {
	return (
		<div className="cv-profile-card-stats">
			{stats.map(([label, value]) =>
				value === undefined ? null : (
					<span key={label}>
						<strong>{value.toLocaleString()}</strong> {label}
					</span>
				),
			)}
		</div>
	);
}

function GitHubCard({ contact }: { contact: Contact }) {
	const github = contact.socialProfiles?.github;
	const login = github?.login || contact.label;

	return (
		<ProfileCard
			avatar={
				<ProfileAvatar src={github?.avatarUrl} fallback={contact.avatar} />
			}
			name={github?.name || login}
			detail={`@${login}`}
			bio={github?.bio}
			bioLang="ko"
			action={contact.action}
			external={contact.external}
		>
			<div className="cv-github-contributions" aria-hidden="true">
				{github?.contributionLevels.map((level, day) => (
					<i key={`day-${day}`} data-level={level} />
				))}
			</div>
			<ProfileStats
				stats={[
					["contributions", github?.contributions],
					["followers", github?.followers],
				]}
			/>
		</ProfileCard>
	);
}

function ScholarCard({ contact }: { contact: Contact }) {
	const scholar = contact.socialProfiles?.googleScholar;
	const years = scholar?.citationsByYear ?? [];
	const most = Math.max(1, ...years.map(({ citations }) => citations));

	return (
		<ProfileCard
			avatar={<ProfileAvatar fallback={contact.avatar} />}
			name={scholar?.name || contact.profileName}
			detail={scholar?.affiliation}
			bio={scholar?.interests.join(", ")}
			bioLang="en"
			action={contact.action}
			external={contact.external}
		>
			{scholar ? (
				<div className="cv-scholar-citations">
					<div
						className="cv-scholar-chart"
						role="img"
						aria-label={years
							.map(({ year, citations }) => `${year}: ${citations} citations`)
							.join(", ")}
					>
						{years.map(({ year, citations }) => (
							<span key={year} aria-hidden="true">
								<i
									style={{
										height: `${Math.max(8, (citations / most) * 100)}%`,
									}}
								/>
								<small>{year}</small>
							</span>
						))}
					</div>
					<ProfileStats
						stats={[
							["citations", scholar.citations],
							["h-index", scholar.hIndex],
							["i10-index", scholar.i10Index],
						]}
					/>
				</div>
			) : null}
		</ProfileCard>
	);
}

function SocialCard({ contact }: { contact: Contact }) {
	const bluesky =
		contact.platform === "bluesky"
			? contact.socialProfiles?.bluesky
			: undefined;

	return (
		<ProfileCard
			avatar={
				<ProfileAvatar src={bluesky?.avatarUrl} fallback={contact.avatar} />
			}
			name={bluesky?.displayName || contact.profileName}
			detail={bluesky ? `@${bluesky.handle}` : contact.label}
			bio={bluesky?.description}
			bioLang="zh-CN"
			action={contact.action}
			external={contact.external}
		>
			{bluesky ? (
				<ProfileStats
					stats={[
						["followers", bluesky.followersCount],
						["posts", bluesky.postsCount],
					]}
				/>
			) : null}
		</ProfileCard>
	);
}

function EmailCard({ contact }: { contact: Contact }) {
	const t = useTranslations();
	return (
		<>
			<div className="cv-email-envelope cv-locale-sans">
				{/* The visitor writes, so the owner's address is the one in the middle. */}
				<div className="cv-email-envelope-return">
					<span>From</span>
					<strong>{t("content.you")}</strong>
				</div>
				<div className="cv-email-envelope-stamps" aria-hidden="true">
					<div className="cv-email-envelope-stamp cv-email-envelope-stamp-portrait">
						<Image src={contact.avatar} alt="" width={32} height={32} />
						<span>CV MAIL</span>
					</div>
					<div className="cv-email-envelope-stamp cv-email-envelope-stamp-mark">
						<span className="cv-email-envelope-stamp-star">✦</span>
						<span>POST</span>
					</div>
				</div>
				<div className="cv-email-envelope-postmark" aria-hidden="true" />
				<div className="cv-email-envelope-address">
					<span>To</span>
					<strong>{contact.profileName}</strong>
					<div>
						<ObfuscatedEmailLabel email={contact.value} />
					</div>
				</div>
			</div>
			<CardCaption title={contact.action} />
		</>
	);
}

function ContactCard({ contact }: { contact: Contact }) {
	switch (contact.platform) {
		case "email":
			return <EmailCard contact={contact} />;
		case "github":
			return <GitHubCard contact={contact} />;
		case "googleScholar":
			return <ScholarCard contact={contact} />;
		case "bluesky":
		case "wechat":
			return <SocialCard contact={contact} />;
		default:
			return (
				<CardCaption
					title={contact.label}
					detail={new URL(contact.value).hostname.replace(/^www\./, "")}
				/>
			);
	}
}

export function ContactHoverCard({
	contact,
	side,
	children,
}: {
	contact: Contact;
	side: "top" | "bottom";
	children: ReactNode;
}) {
	const { href, external } = contact;

	return (
		<HoverCard>
			<HoverCardTrigger asChild>{children}</HoverCardTrigger>
			<HoverCardContent
				side={side}
				align="start"
				sideOffset={10}
				collisionPadding={16}
				className="cv-hover-card"
				link={href ? { href, external } : undefined}
			>
				<ContactCard contact={contact} />
			</HoverCardContent>
		</HoverCard>
	);
}

/** Gives a link in the text the card that the same contact has in the sidebar. */
export function ContactPreview({
	href,
	title,
	children,
}: {
	href?: string;
	title?: string;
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
		<LinkPreview href={href} title={title}>
			{children}
		</LinkPreview>
	);
}
