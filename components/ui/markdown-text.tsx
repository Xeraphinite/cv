"use client";

import { useMarkdownDocuments } from "./markdown-provider";
import { Icon, type IconifyIcon } from "@/components/ui/icon";
import { LinkPreview } from "@/components/ui/link-preview";
import { MDXProvider, useMDXComponents } from "@mdx-js/react";
import { useLocale } from "next-intl";
import type { MDXComponents } from "mdx/types.js";
import type {
	AnchorHTMLAttributes,
	ComponentType,
	HTMLAttributes,
	ReactNode,
} from "react";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
	decodeEmailFromClient,
	encodeEmailForClient,
	getEmailFromMailtoHref,
	toObfuscatedMailtoHref,
} from "@/lib/email-obfuscation";
import { Silent } from "@/components/layout/reading-text";
import { inkEmoji } from "@/lib/emoji";
import { KEPT_IN_READER } from "@/lib/reader";
import { cn, getFontClass } from "@/lib/utils";

/** Icons by host name, with `mailto` for email links. */
type LinkSigns = Record<string, string | IconifyIcon>;

/** Wraps a link and shows a card for where it leads. */
type LinkCard = ComponentType<{
	href?: string;
	title?: string;
	children: ReactNode;
}>;

interface MarkdownTextProps {
	content?: string;
	className?: string;
	inline?: boolean;
	showLinkIcon?: boolean;
	/** Links that carry a sign and look like the names in Skills. */
	linkSigns?: LinkSigns;
	linkCard?: LinkCard;
	mdxComponents?: MDXComponents;
}

const LINK_CLASS_NAME = "inline-url-link";
const SIGNED_LINK_CLASS_NAME =
	"cv-word cv-locale-sans whitespace-nowrap font-medium no-underline hover:no-underline";
const EMPTY_MDX_COMPONENTS: MDXComponents = {};

function ObfuscatedInlineEmail({ email }: { email: string }) {
	const encoded = useMemo(() => encodeEmailForClient(email), [email]);
	const [decoded, setDecoded] = useState("");

	useEffect(() => {
		setDecoded(decodeEmailFromClient(encoded));
	}, [encoded]);

	return <>{decoded || "\u00a0"}</>;
}

function hostOf(href: string) {
	return URL.canParse(href) ? new URL(href).hostname : "";
}

function MarkdownAnchor({
	children,
	className,
	href,
	linkCard: Card,
	linkSigns,
	showLinkIcon,
	title,
	...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
	linkCard: LinkCard;
	linkSigns?: LinkSigns;
	showLinkIcon: boolean;
}) {
	const resolvedHref = href ?? "";
	const mailtoEmail = getEmailFromMailtoHref(resolvedHref);
	const effectiveHref = mailtoEmail
		? toObfuscatedMailtoHref(mailtoEmail)
		: resolvedHref;
	const isExternal = /^https?:\/\//.test(resolvedHref);
	const childrenText = typeof children === "string" ? children : "";
	const linkContent =
		mailtoEmail && childrenText.includes("@") ? (
			<ObfuscatedInlineEmail email={mailtoEmail} />
		) : (
			children
		);

	const sign = linkSigns?.[mailtoEmail ? "mailto" : hostOf(resolvedHref)];

	return (
		<Card href={resolvedHref} title={childrenText}>
			<a
				{...props}
				href={effectiveHref}
				className={cn(
					sign ? SIGNED_LINK_CLASS_NAME : LINK_CLASS_NAME,
					className,
				)}
				target={isExternal ? "_blank" : props.target}
				rel={isExternal ? "noopener noreferrer" : props.rel}
				title={title}
			>
				{sign ? <Icon icon={sign} aria-hidden="true" /> : null}
				<span className={sign ? undefined : "inline-url-link-text"}>
					{linkContent}
				</span>
				{/* The arrow leads away from the site. */}
				{showLinkIcon && !sign && !resolvedHref.startsWith("/") ? (
					<span
						className="cv-inline-icon inline-url-link-icon"
						aria-hidden="true"
					>
						<Icon icon="mingcute:arrow-right-up-fill" />
					</span>
				) : null}
			</a>
		</Card>
	);
}

/** An emoji in the ink of the text around it. */
function InkEmoji({ children }: { children: string }) {
	return (
		<>
			<span role="img" aria-label={children} className="cv-ink-emoji">
				<Icon icon={inkEmoji[children]} aria-hidden="true" />
			</span>
			<Silent>{children}</Silent>
		</>
	);
}

function createMarkdownComponents(
	inline: boolean,
	showLinkIcon: boolean,
	linkSigns: LinkSigns | undefined,
	linkCard: LinkCard,
	serifFontClass: string,
	mdxComponents: MDXComponents,
): MDXComponents {
	const Paragraph = ({
		children,
		className,
		...props
	}: HTMLAttributes<HTMLElement>) =>
		inline ? (
			<Fragment>{children}</Fragment>
		) : (
			<p
				{...props}
				className={cn("cv-text leading-relaxed", serifFontClass, className)}
			>
				{children}
			</p>
		);

	return {
		...mdxComponents,
		InkEmoji,
		a: (props) => (
			<MarkdownAnchor
				{...props}
				showLinkIcon={showLinkIcon}
				linkSigns={linkSigns}
				linkCard={linkCard}
			/>
		),
		p: Paragraph,
		ul: ({ className, ...props }) => (
			<ul
				{...props}
				className={cn("list-disc pl-5", serifFontClass, className)}
			/>
		),
		ol: ({ className, ...props }) => (
			<ol
				{...props}
				className={cn("list-decimal pl-5", serifFontClass, className)}
			/>
		),
		li: ({ className, ...props }) => (
			<li {...props} className={cn(serifFontClass, className)} />
		),
		code: ({ className, ...props }) => (
			<code {...props} className={cn("font-mono", className)} />
		),
		pre: ({ className, ...props }) => (
			<pre
				{...props}
				className={cn(
					"overflow-x-auto rounded-md bg-muted/60 p-3 font-mono text-base",
					className,
				)}
			/>
		),
	};
}

export function MarkdownText({
	content,
	className,
	inline = false,
	mdxComponents = EMPTY_MDX_COMPONENTS,
	showLinkIcon = true,
	linkSigns,
	linkCard = LinkPreview,
}: MarkdownTextProps) {
	const locale = useLocale();
	const documents = useMarkdownDocuments();
	const serifFontClass = getFontClass(locale, "serif");
	const components = useMDXComponents(
		useMemo(
			() =>
				createMarkdownComponents(
					inline,
					showLinkIcon,
					linkSigns,
					linkCard,
					serifFontClass,
					mdxComponents,
				),
			[
				inline,
				linkCard,
				linkSigns,
				mdxComponents,
				serifFontClass,
				showLinkIcon,
			],
		),
	);
	if (!content?.trim()) {
		return null;
	}

	// Every text is on a prerendered page, so a missing one stops the build.
	if (!documents.has(content)) {
		throw new Error(
			"Missing prerendered Markdown. Register the text in cv-markdown.tsx.",
		);
	}

	const Wrapper = inline ? "span" : "div";
	const blockSpacingClass = inline
		? ""
		: `[&_ol+*]:mt-4 [&_p+p]:mt-4 [&_ul+*]:mt-4 ${KEPT_IN_READER}`;

	return (
		<Wrapper
			className={cn(
				"markdown-text-root",
				blockSpacingClass,
				serifFontClass,
				className,
			)}
		>
			<MDXProvider components={components} disableParentContext>
				{documents.get(content)}
			</MDXProvider>
		</Wrapper>
	);
}
