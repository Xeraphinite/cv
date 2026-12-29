"use client";

import {
	ContactHoverCard,
	ObfuscatedEmailLabel,
	useContacts,
} from "@/components/sections/contact-card";
import { HeroLocation } from "@/components/sections/hero-location";
import { Icon } from "@/components/ui/icon";

/** Where the owner is and how to reach them, in the left column of a page. */
export function ContactList({ location }: { location?: string }) {
	const contacts = useContacts();

	return (
		<>
			{location ? <HeroLocation location={location} /> : null}
			{contacts.map((contact) => {
				const { platform, href, external } = contact;
				const content = (
					<>
						<div className="relative h-4 w-4">
							<Icon
								icon={contact.iconLine}
								className="absolute inset-0 h-4 w-4 transition-opacity duration-200 group-hover:opacity-0"
							/>
							<Icon
								icon={contact.icon}
								className="absolute inset-0 h-4 w-4 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
							/>
						</div>
						<span className="break-all">
							{platform === "email" ? (
								<ObfuscatedEmailLabel email={contact.value} />
							) : (
								contact.label
							)}
						</span>
					</>
				);

				return (
					<ContactHoverCard key={platform} contact={contact} side="top">
						{href ? (
							<a
								href={href}
								target={external ? "_blank" : undefined}
								rel={external ? "noopener noreferrer" : undefined}
								className="cv-contact-link group"
							>
								{content}
							</a>
						) : (
							<span className="cv-contact-link group" tabIndex={0} role="note">
								{content}
							</span>
						)}
					</ContactHoverCard>
				);
			})}
		</>
	);
}
