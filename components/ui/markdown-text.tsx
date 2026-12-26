"use client";

import { evaluateSync } from "@mdx-js/mdx";
import { Icon } from "@/components/ui/icon";
import { LinkPreview } from "@/components/ui/link-preview";
import { useMDXComponents } from "@mdx-js/react";
import { useLocale } from "next-intl";
import type { MDXComponents } from "mdx/types.js";
import type {
	AnchorHTMLAttributes,
	ComponentType,
	HTMLAttributes,
} from "react";
import { useEffect, useMemo, useState } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import rehypeKatex from "rehype-katex";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import {
	decodeEmailFromClient,
	encodeEmailForClient,
	getEmailFromMailtoHref,
	toObfuscatedMailtoHref,
} from "@/lib/email-obfuscation";
import { inkEmoji } from "@/lib/emoji";
import { cn, getFontClass } from "@/lib/utils";

/** Icon IDs by host name, with `mailto` for email links. */
type LinkSigns = Record<string, string>;

interface MarkdownTextProps {
	content?: string;
	className?: string;
	inline?: boolean;
	showLinkIcon?: boolean;
	/** Links that carry a sign and look like the names in Skills. */
	linkSigns?: LinkSigns;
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
	linkSigns,
	showLinkIcon,
	title,
	...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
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
		<LinkPreview href={resolvedHref}>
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
				{showLinkIcon && !sign ? (
					<span
						className="cv-inline-icon inline-url-link-icon"
						aria-hidden="true"
					>
						<Icon icon="mingcute:arrow-right-up-fill" />
					</span>
				) : null}
			</a>
		</LinkPreview>
	);
}

const EMOJI = new RegExp(Object.keys(inkEmoji).join("|"), "gu");

/** An emoji in the ink of the text around it. */
function InkEmoji({ children }: { children: string }) {
	return (
		<span role="img" aria-label={children} className="cv-ink-emoji">
			<Icon icon={inkEmoji[children]} aria-hidden="true" />
		</span>
	);
}

function createMarkdownComponents(
	inline: boolean,
	showLinkIcon: boolean,
	linkSigns: LinkSigns | undefined,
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
				className={cn("text-base leading-relaxed", serifFontClass, className)}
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

function compileMarkdown(
	source: string,
	components: MDXComponents,
): ComponentType<{ components?: MDXComponents }> | null {
	try {
		const evaluated = evaluateSync(source, {
			Fragment,
			jsx,
			jsxs,
			remarkPlugins: [remarkGfm, remarkBreaks, remarkMath],
			rehypePlugins: [rehypeKatex],
			useMDXComponents: () => components,
		});

		return evaluated.default;
	} catch (error) {
		console.error("Failed to evaluate markdown content:", error);
		return null;
	}
}

export function MarkdownText({
	content,
	className,
	inline = false,
	mdxComponents = EMPTY_MDX_COMPONENTS,
	showLinkIcon = true,
	linkSigns,
}: MarkdownTextProps) {
	const locale = useLocale();
	const normalizedContent = content
		?.replace(/\r\n?/g, "\n")
		.replace(EMOJI, "<InkEmoji>$&</InkEmoji>")
		.trim();
	const serifFontClass = getFontClass(locale, "serif");
	const components = useMDXComponents(
		useMemo(
			() =>
				createMarkdownComponents(
					inline,
					showLinkIcon,
					linkSigns,
					serifFontClass,
					mdxComponents,
				),
			[inline, linkSigns, mdxComponents, serifFontClass, showLinkIcon],
		),
	);
	const Content = useMemo(
		() =>
			normalizedContent ? compileMarkdown(normalizedContent, components) : null,
		[components, normalizedContent],
	);

	if (!normalizedContent) {
		return null;
	}

	const Wrapper = inline ? "span" : "div";
	const blockSpacingClass = inline
		? ""
		: "[&_ol+*]:mt-4 [&_p+p]:mt-4 [&_ul+*]:mt-4";

	return (
		<Wrapper
			className={cn(
				"markdown-text-root",
				blockSpacingClass,
				serifFontClass,
				className,
			)}
		>
			{Content ? <Content components={components} /> : normalizedContent}
		</Wrapper>
	);
}
