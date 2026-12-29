"use client";

import { useMarkdownDocuments } from "./markdown-provider";
import { HeldSign } from "@/components/ui/held-sign";
import { Icon } from "@/components/ui/icon";
import { LinkPreview } from "@/components/ui/link-preview";
import { LinkSign } from "@/components/ui/link-sign";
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
	linkCard?: LinkCard;
	mdxComponents?: MDXComponents;
}

const EMPTY_MDX_COMPONENTS: MDXComponents = {};

function ObfuscatedInlineEmail({ email }: { email: string }) {
	const encoded = useMemo(() => encodeEmailForClient(email), [email]);
	const [decoded, setDecoded] = useState("");

	useEffect(() => {
		setDecoded(decodeEmailFromClient(encoded));
	}, [encoded]);

	return <>{decoded || "\u00a0"}</>;
}

function MarkdownAnchor({
	children,
	className,
	href,
	linkCard: Card,
	title,
	...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
	linkCard: LinkCard;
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

	return (
		<Card href={resolvedHref} title={childrenText}>
			<a
				{...props}
				href={effectiveHref}
				className={cn(
					"cv-word cv-locale-sans font-medium no-underline hover:no-underline",
					className,
				)}
				data-hover-sound="tick"
				target={isExternal ? "_blank" : props.target}
				rel={isExternal ? "noopener noreferrer" : props.rel}
				title={title}
			>
				<HeldSign sign={<LinkSign href={resolvedHref} />}>
					{linkContent}
				</HeldSign>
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
		a: (props) => <MarkdownAnchor {...props} linkCard={linkCard} />,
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
					linkCard,
					serifFontClass,
					mdxComponents,
				),
			[inline, linkCard, mdxComponents, serifFontClass],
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
