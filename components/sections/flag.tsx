import { Icon } from "@/components/ui/icon";

const flags = {
	china: "twemoji:flag-china",
	hongKong: "twemoji:flag-hong-kong-sar-china",
	japan: "twemoji:flag-japan",
	southKorea: "twemoji:flag-south-korea",
	unitedStates: "twemoji:flag-united-states",
};

/** The flag before a language in About: `<Flag of="japan" />日本語`. */
export function Flag({ of }: { of: keyof typeof flags }) {
	return (
		<>
			<Icon icon={flags[of]} className="cv-flag" aria-hidden="true" />
			{/* The flag never ends a line without its language. */}
			{"\u2060"}
		</>
	);
}
