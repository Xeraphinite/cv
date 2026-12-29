"use client";

import { useLinkStatus } from "next/link";

/**
 * Three dots of ink behind a link whose page is still on its way. Pages are
 * fetched ahead, so they show only on a slow line. Put it inside the <Link>.
 */
export function LinkPending() {
	const { pending } = useLinkStatus();

	return (
		<span
			className="cv-link-pending"
			data-pending={pending || undefined}
			aria-hidden="true"
		>
			<i />
			<i />
			<i />
		</span>
	);
}
